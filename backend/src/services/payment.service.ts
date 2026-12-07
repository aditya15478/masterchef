import crypto from 'crypto';
import Razorpay from 'razorpay';
import Stripe from 'stripe';
import { Payment, PaymentStatus, PaymentMethod, Role } from '@prisma/client';
import { prisma } from '@config/database';
import { config } from '@config/env';
import { logger } from '@config/logger';
import { paymentRepository, PaymentFilterParams, PaymentDetail } from '@repositories/payment.repository';
import { PaginatedResult } from '@app-types/index';
import { PLATFORM_COMMISSION, HTTP_STATUS } from '@constants/index';
import { AppError } from '@middleware/error.middleware';
import { roundCurrency } from '@utils/money.util';

// ---------------------------------------------------------------------------
// Gateway clients (lazy-initialised to avoid hard failures on missing keys)
// ---------------------------------------------------------------------------

let razorpayClient: Razorpay | null = null;
let stripeClient: Stripe | null = null;

function getRazorpay(): Razorpay {
  if (!razorpayClient) {
    const keyId = process.env['RAZORPAY_KEY_ID'];
    const keySecret = process.env['RAZORPAY_KEY_SECRET'];
    if (!keyId || !keySecret) {
      throw new Error('Razorpay credentials not configured');
    }
    razorpayClient = new Razorpay({ key_id: keyId, key_secret: keySecret });
  }
  return razorpayClient;
}

function getStripe(): Stripe {
  if (!stripeClient) {
    const secretKey = process.env['STRIPE_SECRET_KEY'];
    if (!secretKey) {
      throw new Error('Stripe secret key not configured');
    }
    stripeClient = new Stripe(secretKey, { apiVersion: '2023-10-16' });
  }
  return stripeClient;
}

// ---------------------------------------------------------------------------
// Input / output types
// ---------------------------------------------------------------------------

export interface RazorpayInitiateResult {
  orderId: string;
  amount: number;
  currency: string;
  key: string;
}

export interface StripeInitiateResult {
  clientSecret: string;
  paymentIntentId: string;
}

export interface RazorpayVerifyPayload {
  razorpayPaymentId: string;
  razorpayOrderId: string;
  razorpaySignature: string;
}

// ---------------------------------------------------------------------------
// PaymentService
// ---------------------------------------------------------------------------

export class PaymentService {
  /**
   * Create a Razorpay order and a PENDING payment record.
   * Returns enough information for the client to invoke the Razorpay checkout JS SDK.
   */
  async initiateRazorpay(
    bookingId: string,
    userId: string,
  ): Promise<RazorpayInitiateResult> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    if (booking.userId !== userId) {
      throw Object.assign(new Error('Forbidden: booking does not belong to you'), {
        statusCode: 403,
      });
    }

    // Guard: only one payment per booking
    const existing = await paymentRepository.findByBookingId(bookingId);
    if (existing && existing.paymentStatus !== PaymentStatus.FAILED) {
      throw Object.assign(new Error('Payment has already been initiated for this booking'), {
        statusCode: 409,
      });
    }

    const amountPaise = Math.round(booking.agreedPrice * 100); // Razorpay expects paise

    const order = await getRazorpay().orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `booking_${bookingId}`,
    });

    const platformFee = roundCurrency(booking.agreedPrice * PLATFORM_COMMISSION);
    const chefAmount = roundCurrency(booking.agreedPrice - platformFee);

    await paymentRepository.create({
      bookingId,
      amount: booking.agreedPrice,
      platformFee,
      chefAmount,
      paymentMethod: PaymentMethod.RAZORPAY,
      razorpayOrderId: order.id,
    });

    const keyId = process.env['RAZORPAY_KEY_ID']!;

    return {
      orderId: order.id,
      amount: amountPaise,
      currency: 'INR',
      key: keyId,
    };
  }

  /**
   * Verify a Razorpay payment signature using HMAC-SHA256.
   * Returns true when the signature is valid.
   */
  verifyRazorpay(
    razorpayPaymentId: string,
    razorpayOrderId: string,
    razorpaySignature: string,
  ): boolean {
    const keySecret = process.env['RAZORPAY_KEY_SECRET'];
    if (!keySecret) {
      throw new Error('Razorpay key secret not configured');
    }

    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(razorpaySignature, 'hex'),
    );
  }

  /**
   * After successful Razorpay verification, mark payment as COMPLETED.
   */
  async captureRazorpay(
    bookingId: string,
    paymentData: RazorpayVerifyPayload,
  ): Promise<Payment> {
    const isValid = this.verifyRazorpay(
      paymentData.razorpayPaymentId,
      paymentData.razorpayOrderId,
      paymentData.razorpaySignature,
    );

    if (!isValid) {
      throw Object.assign(new Error('Payment verification failed: invalid signature'), {
        statusCode: 400,
      });
    }

    const payment = await paymentRepository.findByBookingId(bookingId);
    if (!payment) {
      throw Object.assign(new Error('Payment record not found'), { statusCode: 404 });
    }

    if (payment.paymentStatus === PaymentStatus.COMPLETED) {
      throw Object.assign(new Error('Payment has already been completed'), { statusCode: 409 });
    }

    const updated = await paymentRepository.updateStatus(
      payment.id,
      PaymentStatus.COMPLETED,
      paymentData.razorpayPaymentId,
    );

    logger.info('[PaymentService] Razorpay payment captured', {
      paymentId: payment.id,
      bookingId,
      transactionId: paymentData.razorpayPaymentId,
    });

    return updated;
  }

  /**
   * Create a Stripe PaymentIntent and a PENDING payment record.
   * Returns the clientSecret for Stripe Elements / Payment Sheet.
   */
  async initiateStripe(
    bookingId: string,
    userId: string,
  ): Promise<StripeInitiateResult> {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: { select: { email: true } } },
    });

    if (!booking) {
      throw Object.assign(new Error('Booking not found'), { statusCode: 404 });
    }

    if (booking.userId !== userId) {
      throw Object.assign(new Error('Forbidden: booking does not belong to you'), {
        statusCode: 403,
      });
    }

    const existing = await paymentRepository.findByBookingId(bookingId);
    if (existing && existing.paymentStatus !== PaymentStatus.FAILED) {
      throw Object.assign(new Error('Payment has already been initiated for this booking'), {
        statusCode: 409,
      });
    }

    const amountCents = Math.round(booking.agreedPrice * 100); // Stripe expects cents

    const paymentIntent = await getStripe().paymentIntents.create({
      amount: amountCents,
      currency: 'usd',
      receipt_email: booking.user.email,
      metadata: { bookingId, userId },
      automatic_payment_methods: { enabled: true },
    });

    const platformFee = roundCurrency(booking.agreedPrice * PLATFORM_COMMISSION);
    const chefAmount = roundCurrency(booking.agreedPrice - platformFee);

    await paymentRepository.create({
      bookingId,
      amount: booking.agreedPrice,
      platformFee,
      chefAmount,
      paymentMethod: PaymentMethod.STRIPE,
      stripePaymentIntentId: paymentIntent.id,
    });

    return {
      clientSecret: paymentIntent.client_secret!,
      paymentIntentId: paymentIntent.id,
    };
  }

  /**
   * Handle incoming Stripe webhook events.
   * Marks the payment as COMPLETED or FAILED based on the event type.
   */
  async handleStripeWebhook(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object as Stripe.PaymentIntent;
        const bookingId = pi.metadata['bookingId'];
        if (!bookingId) {
          logger.warn('[PaymentService] Stripe webhook: missing bookingId in metadata', {
            piId: pi.id,
          });
          return;
        }
        const payment = await paymentRepository.findByBookingId(bookingId);
        if (!payment) {
          logger.warn('[PaymentService] Stripe webhook: no payment record found', { bookingId });
          return;
        }
        await paymentRepository.updateStatus(
          payment.id,
          PaymentStatus.COMPLETED,
          pi.id,
        );
        logger.info('[PaymentService] Stripe payment_intent.succeeded', {
          bookingId,
          piId: pi.id,
        });
        break;
      }

      case 'payment_intent.payment_failed': {
        const pi = event.data.object as Stripe.PaymentIntent;
        const bookingId = pi.metadata['bookingId'];
        if (bookingId) {
          const payment = await paymentRepository.findByBookingId(bookingId);
          if (payment) {
            await paymentRepository.updateStatus(payment.id, PaymentStatus.FAILED);
          }
        }
        logger.warn('[PaymentService] Stripe payment_intent.payment_failed', { piId: pi.id });
        break;
      }

      default:
        logger.debug('[PaymentService] Unhandled Stripe webhook event', { type: event.type });
    }
  }

  /**
   * Construct and verify a Stripe webhook event from the raw request body.
   */
  constructStripeEvent(rawBody: Buffer, signature: string): Stripe.Event {
    const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET'];
    if (!webhookSecret) {
      throw new Error('Stripe webhook secret not configured');
    }
    return getStripe().webhooks.constructEvent(rawBody, signature, webhookSecret);
  }

  /**
   * Release the payment to the chef after service completion.
   * Deducts platform commission and updates payment status to COMPLETED.
   */
  async releaseToChef(bookingId: string): Promise<Payment> {
    const payment = await paymentRepository.findByBookingId(bookingId);
    if (!payment) {
      throw Object.assign(new Error('Payment record not found'), { statusCode: 404 });
    }

    if (payment.paymentStatus !== PaymentStatus.COMPLETED) {
      throw Object.assign(
        new Error('Cannot release funds: payment has not been completed by the customer'),
        { statusCode: 400 },
      );
    }

    // Recalculate to ensure consistency
    const platformFee = roundCurrency(payment.amount * PLATFORM_COMMISSION);
    const chefAmount = roundCurrency(payment.amount - platformFee);

    const updated = await paymentRepository.update(payment.id, {
      platformFee,
      chefAmount,
      paymentStatus: PaymentStatus.COMPLETED,
    });

    logger.info('[PaymentService] Funds released to chef', {
      paymentId: payment.id,
      bookingId,
      chefAmount,
      platformFee,
    });

    return updated;
  }

  /**
   * Wallet balance + recent transactions (cancellation penalties, etc.).
   */
  async getWallet(userId: string) {
    const [user, transactions] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { walletBalance: true } }),
      prisma.walletTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
    return { balance: user?.walletBalance ?? 0, transactions };
  }

  /**
   * Refund the customer when a booking is cancelled.
   * Refunds `refundAmount` (payment amount minus any cancellation fee) through
   * the original gateway and marks the payment REFUNDED. No-op when the customer
   * never completed payment or there is nothing to refund.
   * Throws (so the caller can abort the cancellation) if the gateway refuses.
   */
  async refundForCancellation(
    bookingId: string,
    refundAmount: number,
    reason: string,
  ): Promise<void> {
    const payment = await paymentRepository.findByBookingId(bookingId);
    if (!payment || payment.paymentStatus !== PaymentStatus.COMPLETED || refundAmount <= 0) {
      return;
    }

    try {
      if (payment.paymentMethod === PaymentMethod.STRIPE && payment.transactionId) {
        await getStripe().refunds.create({
          payment_intent: payment.transactionId,
          amount: Math.round(refundAmount * 100),
          reason: 'requested_by_customer',
        });
      } else if (payment.paymentMethod === PaymentMethod.RAZORPAY && payment.transactionId) {
        await getRazorpay().payments.refund(payment.transactionId, {
          amount: Math.round(refundAmount * 100),
          notes: { reason },
        });
      }
    } catch (err) {
      logger.error('[PaymentService] Cancellation refund failed', {
        bookingId,
        error: (err as Error).message,
      });
      throw new AppError(
        'The refund could not be processed right now. Your booking has not been cancelled - please try again.',
        HTTP_STATUS.BAD_REQUEST,
        'REFUND_FAILED',
      );
    }

    await paymentRepository.updateStatus(payment.id, PaymentStatus.REFUNDED);
    logger.info('[PaymentService] Cancellation refund issued', { bookingId, refundAmount });
  }

  /**
   * Process a refund for a booking (admin action).
   */
  async refund(bookingId: string, reason: string): Promise<Payment> {
    const payment = await paymentRepository.findByBookingId(bookingId);
    if (!payment) {
      throw Object.assign(new Error('Payment record not found'), { statusCode: 404 });
    }

    if (payment.paymentStatus === PaymentStatus.REFUNDED) {
      throw Object.assign(new Error('Payment has already been refunded'), { statusCode: 409 });
    }

    if (payment.paymentStatus === PaymentStatus.PENDING) {
      throw Object.assign(new Error('Cannot refund a payment that has not been completed'), {
        statusCode: 400,
      });
    }

    // Issue gateway-level refund
    if (payment.paymentMethod === PaymentMethod.STRIPE && payment.transactionId) {
      await getStripe().refunds.create({
        payment_intent: payment.transactionId,
        reason: 'requested_by_customer',
      });
    } else if (payment.paymentMethod === PaymentMethod.RAZORPAY && payment.transactionId) {
      await getRazorpay().payments.refund(payment.transactionId, {
        amount: Math.round(payment.amount * 100),
        notes: { reason },
      });
    }

    const updated = await paymentRepository.updateStatus(payment.id, PaymentStatus.REFUNDED);

    logger.info('[PaymentService] Payment refunded', {
      paymentId: payment.id,
      bookingId,
      reason,
    });

    return updated;
  }

  /**
   * Get paginated payments for a specific user.
   */
  async getByUser(userId: string, params: PaymentFilterParams): Promise<PaginatedResult<Payment>> {
    return paymentRepository.findByUser(userId, params);
  }

  /**
   * Get all payments with pagination (admin).
   */
  async getAll(params: PaymentFilterParams): Promise<PaginatedResult<Payment>> {
    return paymentRepository.findAll(params);
  }

  /**
   * Get a single payment by ID.
   * Only the booking's customer, the booking's chef, or an admin may view it.
   */
  async getById(id: string, requester: { userId: string; role: Role }): Promise<PaymentDetail> {
    const payment = await paymentRepository.findById(id);
    if (!payment) {
      throw new AppError('Payment record not found.', HTTP_STATUS.NOT_FOUND, 'PAYMENT_NOT_FOUND');
    }

    const isParticipant =
      payment.booking.userId === requester.userId || payment.booking.chefId === requester.userId;
    if (requester.role !== Role.ADMIN && !isParticipant) {
      throw new AppError('You do not have access to this payment.', HTTP_STATUS.FORBIDDEN, 'PAYMENT_FORBIDDEN');
    }

    return payment;
  }
}

export const paymentService = new PaymentService();
