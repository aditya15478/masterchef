import { Booking, BookingStatus, RequestStatus, Role, NotificationType, Prisma, WalletTxnType } from '@prisma/client';
import { prisma } from '@config/database';
import { AppError } from '@middleware/error.middleware';
import { HTTP_STATUS, ERROR_MESSAGES, PLATFORM_COMMISSION } from '@constants/index';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { emitToUser, emitToBooking } from '@websocket/index';
import {
  bookingRepository,
  BookingDetail,
  BookingListItem,
} from '@repositories/booking.repository';
import { requestRepository } from '@repositories/request.repository';
import { CreateDirectBookingInput } from '@validators/booking.validator';
import { roundCurrency } from '@utils/money.util';
import { getCancellationQuote, CancellationQuote } from '@utils/cancellationPolicy.util';
import { walletService } from '@services/wallet.service';
import { paymentService } from '@services/payment.service';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Persist a notification record and emit a real-time event to the recipient.
 */
async function notify(
  userId: string,
  type: NotificationType,
  message: string,
  meta: Record<string, unknown> = {},
): Promise<void> {
  // Fire-and-forget: failure to notify should not abort the business transaction
  prisma.notification
    .create({ data: { userId, type, message } })
    .then(() => {
      emitToUser(userId, 'notification:new', { type, message, ...meta });
    })
    .catch(() => {
      // Intentionally swallowed â€” notification failure is non-fatal
    });
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class BookingService {
  /**
   * A USER books a specific chef directly (platform-fixed price).
   * The Request stays OPEN (isDirectBooking = true keeps it out of other chefs'
   * open feed) until the targeted chef actually accepts; the Booking starts PENDING.
   */
  async createDirectBooking(
    userId: string,
    dto: CreateDirectBookingInput,
  ): Promise<Booking> {
    // Verify the chef exists
    const chef = await prisma.user.findUnique({ where: { id: dto.chefId } });
    if (!chef || chef.role !== Role.CHEF) {
      throw new AppError('Chef not found.', HTTP_STATUS.NOT_FOUND, 'CHEF_NOT_FOUND');
    }

    const [request, booking] = await prisma.$transaction(async (tx) => {
      const req = await tx.request.create({
        data: {
          userId,
          dishName: dto.dishName,
          cuisine: dto.cuisine,
          peopleCount: dto.peopleCount,
          date: new Date(dto.date),
          time: dto.time,
          budget: dto.budget,
          ingredientsList: dto.ingredientsList ?? [],
          isDirectBooking: true,
        },
      });

      const bk = await tx.booking.create({
        data: {
          requestId: req.id,
          userId,
          chefId: dto.chefId,
          agreedPrice: dto.budget,
          bookingStatus: BookingStatus.PENDING,
        },
      });

      return [req, bk];
    });

    // Notify the chef they have a new booking request to respond to
    await notify(
      dto.chefId,
      NotificationType.BOOKING_REQUEST,
      `You have a new booking request for "${dto.dishName}". Please accept or decline.`,
      { bookingId: booking.id, requestId: request.id },
    );

    return booking;
  }

  /**
   * A CHEF accepts an open request at its fixed budget (no negotiation).
   * The request must be OPEN; the booking is created ACCEPTED immediately —
   * there is no separate customer- or chef-side confirmation step in this
   * fixed-price, first-to-accept marketplace.
   */
  async createOffer(
    chefUserId: string,
    requestId: string,
    agreedPrice: number,
  ): Promise<Booking> {
    // Verify the request exists and is still open
    const request = await requestRepository.findById(requestId);

    if (!request) {
      throw new AppError(
        ERROR_MESSAGES.REQUEST_NOT_FOUND,
        HTTP_STATUS.NOT_FOUND,
        'REQUEST_NOT_FOUND',
      );
    }

    if (request.status !== RequestStatus.OPEN || request.isDirectBooking) {
      throw new AppError(
        ERROR_MESSAGES.REQUEST_NOT_OPEN,
        HTTP_STATUS.BAD_REQUEST,
        'REQUEST_NOT_OPEN',
      );
    }

    // Prevent a chef from double-accepting the same request (e.g. a double click)
    const duplicate = await prisma.booking.findFirst({
      where: { requestId, chefId: chefUserId },
    });

    if (duplicate) {
      throw new AppError(
        'You have already accepted this request.',
        HTTP_STATUS.CONFLICT,
        'OFFER_ALREADY_EXISTS',
      );
    }

    // Create the booking as ACCEPTED and assign the request in one transaction
    const [booking] = await prisma.$transaction([
      prisma.booking.create({
        data: {
          requestId,
          userId: request.userId,
          chefId: chefUserId,
          agreedPrice,
          bookingStatus: BookingStatus.ACCEPTED,
          acceptedAt: new Date(),
        },
      }),
      prisma.request.update({
        where: { id: requestId },
        data: { status: RequestStatus.ASSIGNED },
      }),
    ]);

    emitToBooking(booking.id, 'booking:statusChanged', {
      bookingId: booking.id,
      status: BookingStatus.ACCEPTED,
    });

    // Notify the customer that a chef has accepted their request
    await notify(
      request.userId,
      NotificationType.BOOKING_ACCEPTED,
      `A chef has accepted your request for "${request.dishName}" and is ready to cook!`,
      { bookingId: booking.id, requestId },
    );

    return booking;
  }

  /**
   * The CHEF accepts a PENDING booking request from a customer.
   * Transitions the booking to ACCEPTED and the parent request to ASSIGNED.
   * All other PENDING bookings on the same request are rejected automatically.
   */
  async accept(bookingId: string, chefUserId: string, role?: Role): Promise<Booking> {
    const booking = await this.requireBooking(bookingId);

    if (booking.chefId !== chefUserId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_OWNED,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (booking.bookingStatus !== BookingStatus.PENDING) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_INVALID_STATUS_TRANSITION,
        HTTP_STATUS.BAD_REQUEST,
        'INVALID_STATUS_TRANSITION',
      );
    }

    // Run acceptance + request assignment + rival rejection in one transaction
    const [accepted] = await prisma.$transaction([
      prisma.booking.update({
        where: { id: bookingId },
        data: { bookingStatus: BookingStatus.ACCEPTED, acceptedAt: new Date() },
      }),
      prisma.request.update({
        where: { id: booking.requestId },
        data: { status: RequestStatus.ASSIGNED },
      }),
      // Reject all other pending offers for the same request
      prisma.booking.updateMany({
        where: {
          requestId: booking.requestId,
          id: { not: bookingId },
          bookingStatus: BookingStatus.PENDING,
        },
        data: { bookingStatus: BookingStatus.REJECTED },
      }),
    ]);

    // Emit real-time booking update to participants
    emitToBooking(bookingId, 'booking:statusChanged', {
      bookingId,
      status: BookingStatus.ACCEPTED,
    });

    // Notify the customer that the chef accepted their booking
    await notify(
      booking.userId,
      NotificationType.BOOKING_ACCEPTED,
      `Your booking has been accepted! The chef is ready to cook for you.`,
      { bookingId },
    );

    return accepted;
  }

  /**
   * The CHEF declines a PENDING booking request from a customer.
   */
  async reject(bookingId: string, chefUserId: string, role?: Role): Promise<Booking> {
    const booking = await this.requireBooking(bookingId);

    if (booking.chefId !== chefUserId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_OWNED,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (booking.bookingStatus !== BookingStatus.PENDING) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_INVALID_STATUS_TRANSITION,
        HTTP_STATUS.BAD_REQUEST,
        'INVALID_STATUS_TRANSITION',
      );
    }

    const updated = await bookingRepository.updateStatus(bookingId, BookingStatus.REJECTED);

    emitToBooking(bookingId, 'booking:statusChanged', {
      bookingId,
      status: BookingStatus.REJECTED,
    });

    await notify(
      booking.userId,
      NotificationType.BOOKING_REJECTED,
      `Your booking request was declined by the chef.`,
      { bookingId },
    );

    return updated;
  }

  /**
   * What would it cost to cancel this booking right now?
   * Used by the UI to show the refund / penalty before the user confirms.
   */
  async getCancellationPreview(
    bookingId: string,
    requestorId: string,
    role: Role,
  ): Promise<
    CancellationQuote & {
      role: Role;
      wasAccepted: boolean;
      refundAmount: number;
      walletPenalty: number;
      /** Fee taken from the customer's wallet (unpaid / pay-at-delivery bookings) */
      walletDeduction: number;
      paymentMethod: string | null;
      canCancel: boolean;
    }
  > {
    const booking = await this.requireBooking(bookingId);
    this.assertParticipant(booking, requestorId, role);

    const actingAs = this.actingRole(booking, requestorId);
    const wasAccepted = booking.bookingStatus === BookingStatus.ACCEPTED;
    const quote = this.quoteFor(booking);
    // Cancelling before the chef accepted is always free.
    const fee = wasAccepted ? quote.fee : 0;
    const paid = booking.payment?.paymentStatus === 'COMPLETED' ? booking.payment.amount : 0;

    return {
      ...quote,
      fee,
      isFree: fee === 0,
      role: actingAs,
      wasAccepted,
      // Customer: refund = amount paid minus the fee. Chef cancelling: customer is refunded in full.
      refundAmount: actingAs === Role.USER ? roundCurrency(Math.max(0, paid - fee)) : paid,
      walletPenalty: actingAs === Role.CHEF ? fee : 0,
      walletDeduction: actingAs === Role.USER && paid === 0 ? fee : 0,
      paymentMethod: booking.payment?.paymentMethod ?? null,
      canCancel: ([BookingStatus.PENDING, BookingStatus.ACCEPTED] as BookingStatus[]).includes(
        booking.bookingStatus,
      ),
    };
  }

  /**
   * Either party (USER or CHEF) can cancel a booking.
   * Cancellation is permitted for PENDING or ACCEPTED bookings only.
   *
   * Fee schedule (see cancellationPolicy.util.ts) is based on hours since the
   * booking was accepted:
   *  - USER cancels  -> fee is kept out of the refund (customer gets the rest back).
   *  - CHEF cancels  -> customer is refunded in full; the fee is debited from the
   *                     chef's wallet.
   * Cancelling a PENDING booking (chef has not accepted yet) is always free.
   */
  async cancel(
    bookingId: string,
    requestorId: string,
    role: Role,
    reason?: string,
  ): Promise<Booking> {
    const cleanReason = reason?.trim() ?? '';
    if (cleanReason.length < 5) {
      throw new AppError(
        'Please tell us why you are cancelling (at least 5 characters).',
        HTTP_STATUS.BAD_REQUEST,
        'REASON_REQUIRED',
      );
    }

    const booking = await this.requireBooking(bookingId);
    this.assertParticipant(booking, requestorId, role);

    const cancellableStatuses: BookingStatus[] = [
      BookingStatus.PENDING,
      BookingStatus.ACCEPTED,
    ];

    if (!cancellableStatuses.includes(booking.bookingStatus)) {
      throw new AppError(
        `Bookings in "${booking.bookingStatus}" status cannot be cancelled.`,
        HTTP_STATUS.BAD_REQUEST,
        'INVALID_STATUS_TRANSITION',
      );
    }

    const actingAs = this.actingRole(booking, requestorId);
    const wasAccepted = booking.bookingStatus === BookingStatus.ACCEPTED;
    const quote = wasAccepted ? this.quoteFor(booking) : null;
    const fee = quote?.fee ?? 0;

    const paid = booking.payment?.paymentStatus === 'COMPLETED' ? booking.payment.amount : 0;
    const refundAmount =
      actingAs === Role.USER ? roundCurrency(Math.max(0, paid - fee)) : paid;

    const walletPaid = paid > 0 && booking.payment?.paymentMethod === 'WALLET';

    // Money first: if the gateway refuses, nothing is cancelled.
    if (paid > 0 && !walletPaid) {
      await paymentService.refundForCancellation(
        bookingId,
        refundAmount,
        `Booking cancelled by ${actingAs.toLowerCase()}`,
      );
    }

    const ops: Prisma.PrismaPromise<unknown>[] = [
      prisma.booking.update({
        where: { id: bookingId },
        data: {
          bookingStatus: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
          cancelledBy: actingAs,
          cancellationReason: cleanReason,
          cancellationFee: fee,
          refundAmount,
        },
      }),
    ];

    if (wasAccepted) {
      // Customer cancelled -> the request is closed. Chef cancelled -> re-open it
      // so another chef can pick it up.
      ops.push(
        prisma.request.update({
          where: { id: booking.requestId },
          data: {
            status: actingAs === Role.CHEF ? RequestStatus.OPEN : RequestStatus.CANCELLED,
          },
        }),
      );
    }

    // Wallet-paid booking: refund goes straight back into the customer's wallet.
    if (walletPaid && booking.payment) {
      ops.push(
        prisma.payment.update({
          where: { id: booking.payment.id },
          data: { paymentStatus: 'REFUNDED' },
        }),
      );
      if (refundAmount > 0) {
        ops.push(
          prisma.walletTransaction.create({
            data: {
              userId: booking.userId,
              bookingId,
              type: WalletTxnType.REFUND,
              amount: refundAmount,
              description: 'Refund for cancelled booking',
            },
          }),
          prisma.user.update({
            where: { id: booking.userId },
            data: { walletBalance: { increment: refundAmount } },
          }),
        );
      }
    }

    // Customer cancelled something they had not paid online (pay-at-delivery / unpaid):
    // the fee is taken from their wallet (may go negative until topped up).
    if (actingAs === Role.USER && paid === 0 && fee > 0) {
      ops.push(
        prisma.walletTransaction.create({
          data: {
            userId: booking.userId,
            bookingId,
            type: WalletTxnType.CANCELLATION_FEE,
            amount: -fee,
            description: `Cancellation fee (${quote?.tierLabel ?? ''})`.trim(),
          },
        }),
        prisma.user.update({
          where: { id: booking.userId },
          data: { walletBalance: { decrement: fee } },
        }),
      );
    }

    // Chef penalty -> wallet debit (balance may go negative until settled).
    if (actingAs === Role.CHEF && fee > 0) {
      ops.push(
        prisma.walletTransaction.create({
          data: {
            userId: booking.chefId,
            bookingId,
            type: WalletTxnType.CANCELLATION_PENALTY,
            amount: -fee,
            description: `Cancellation penalty (${quote?.tierLabel ?? ''})`.trim(),
          },
        }),
        prisma.user.update({
          where: { id: booking.chefId },
          data: { walletBalance: { decrement: fee } },
        }),
      );
    }

    const [cancelled] = await prisma.$transaction(ops);

    emitToBooking(bookingId, 'booking:statusChanged', {
      bookingId,
      status: BookingStatus.CANCELLED,
    });

    // Tell the other party, with the money outcome
    const otherId = actingAs === Role.USER ? booking.chefId : booking.userId;
    const otherMessage =
      actingAs === Role.CHEF
        ? `Your chef cancelled the booking.${paid > 0 ? ` You will receive a full refund of Rs ${refundAmount}.` : ''}`
        : `The customer cancelled the booking.`;
    await notify(otherId, NotificationType.BOOKING_CANCELLED, otherMessage, { bookingId });

    // Confirm to the person who cancelled
    const selfMessage =
      actingAs === Role.USER
        ? paid === 0 && fee > 0
          ? `Booking cancelled. Rs ${fee} cancellation fee was deducted from your wallet.`
          : paid > 0
          ? `Booking cancelled. Refund of Rs ${refundAmount} issued${fee > 0 ? ` (Rs ${fee} cancellation fee applied)` : ''}.`
          : `Booking cancelled${fee > 0 ? ` (cancellation fee of Rs ${fee} applies)` : ''}.`
        : fee > 0
          ? `Booking cancelled. A penalty of Rs ${fee} was deducted from your wallet.`
          : `Booking cancelled with no penalty.`;
    await notify(requestorId, NotificationType.BOOKING_CANCELLED, selfMessage, { bookingId });

    return cancelled as Booking;
  }

  /**
   * CHEF starts work on an ACCEPTED booking â€” transitions to IN_PROGRESS.
   */
  async start(bookingId: string, chefUserId: string, role?: Role): Promise<Booking> {
    const booking = await this.requireBooking(bookingId);

    if (booking.chefId !== chefUserId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_OWNED,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (booking.bookingStatus !== BookingStatus.ACCEPTED) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_INVALID_STATUS_TRANSITION,
        HTTP_STATUS.BAD_REQUEST,
        'INVALID_STATUS_TRANSITION',
      );
    }

    const updated = await bookingRepository.updateStatus(bookingId, BookingStatus.IN_PROGRESS);

    emitToBooking(bookingId, 'booking:statusChanged', {
      bookingId,
      status: BookingStatus.IN_PROGRESS,
    });

    await notify(
      booking.userId,
      NotificationType.BOOKING_STARTED,
      `Your chef has started cooking! Estimated completion coming soon.`,
      { bookingId },
    );

    return updated;
  }

  /**
   * CHEF marks a booking as COMPLETED.
   * Triggers payment release calculation and emits completion event.
   */
  async complete(bookingId: string, chefUserId: string, role?: Role): Promise<Booking> {
    const booking = await this.requireBooking(bookingId);

    if (booking.chefId !== chefUserId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_OWNED,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (booking.bookingStatus !== BookingStatus.IN_PROGRESS) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_INVALID_STATUS_TRANSITION,
        HTTP_STATUS.BAD_REQUEST,
        'INVALID_STATUS_TRANSITION',
      );
    }

    // Compute platform fee and chef payout
    const platformFee = roundCurrency(booking.agreedPrice * PLATFORM_COMMISSION);
    const chefAmount = roundCurrency(booking.agreedPrice - platformFee);

    // Complete booking and update or create payment record in a single transaction
    const [completed] = await prisma.$transaction([
      prisma.booking.update({
        where: { id: bookingId },
        data: {
          bookingStatus: BookingStatus.COMPLETED,
          completionTime: new Date(),
        },
      }),
      prisma.request.update({
        where: { id: booking.requestId },
        data: { status: RequestStatus.COMPLETED },
      }),
      // Upsert the payment record â€” it may have been pre-created during checkout
      prisma.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount: booking.agreedPrice,
          platformFee,
          chefAmount,
          paymentStatus: 'PROCESSING',
          paymentMethod: 'CASH',
        },
        update: {
          // Never downgrade a payment that is already settled
          ...(booking.payment?.paymentStatus === 'COMPLETED' ? {} : { paymentStatus: 'PROCESSING' as const }),
          chefAmount,
          platformFee,
        },
      }),
    ]);

    // Wallet-paid bookings: move the earnings into the chef's wallet now.
    await walletService.releaseToChef(bookingId);

    emitToBooking(bookingId, 'booking:statusChanged', {
      bookingId,
      status: BookingStatus.COMPLETED,
    });

    // Notify both parties
    await notify(
      booking.userId,
      NotificationType.BOOKING_COMPLETED,
      `Your booking is complete! Please leave a review for your chef.`,
      { bookingId },
    );

    await notify(
      booking.chefId,
      NotificationType.PAYMENT_RECEIVED,
      `Booking completed. Payment of â‚¹${chefAmount} is being processed.`,
      { bookingId, chefAmount },
    );

    return completed as Booking;
  }

  /**
   * Paginated bookings list for the customer view.
   */
  async getByUser(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<BookingListItem>> {
    return bookingRepository.findByUser(userId, params);
  }

  /**
   * Paginated bookings list for the chef view.
   */
  async getByChef(
    chefUserId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<BookingListItem>> {
    return bookingRepository.findByChef(chefUserId, params);
  }

  /**
   * ADMIN â€” paginated list of all bookings.
   */
  async getAll(params: PaginationParams): Promise<PaginatedResult<BookingListItem>> {
    return bookingRepository.findAll(params);
  }

  /**
   * Retrieve a full booking detail record.
   * Access control is enforced at the controller level.
   */
  async getById(id: string): Promise<BookingDetail> {
    return this.requireBooking(id);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private assertParticipant(booking: BookingDetail, requestorId: string, role: Role): void {
    const isParticipant =
      booking.userId === requestorId || booking.chefId === requestorId;
    if (!isParticipant && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_OWNED,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }
  }

  /** Which side is cancelling? Admins are treated as the customer side (no wallet penalty). */
  private actingRole(booking: BookingDetail, requestorId: string): Role {
    return booking.chefId === requestorId ? Role.CHEF : Role.USER;
  }

  private quoteFor(booking: BookingDetail): CancellationQuote {
    // Older bookings (created before acceptedAt existed) fall back to createdAt.
    const acceptedAt = booking.acceptedAt ?? booking.createdAt;
    return getCancellationQuote(booking.agreedPrice, acceptedAt);
  }

  /**
   * Load a booking by id or throw a 404 AppError.
   */
  private async requireBooking(id: string): Promise<BookingDetail> {
    const booking = await bookingRepository.findById(id);

    if (!booking) {
      throw new AppError(
        ERROR_MESSAGES.BOOKING_NOT_FOUND,
        HTTP_STATUS.NOT_FOUND,
        'BOOKING_NOT_FOUND',
      );
    }

    return booking;
  }
}

export const bookingService = new BookingService();
