import { Payment, PaymentStatus, PaymentMethod, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { getPrismaSkipTake, buildPaginatedResult } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface CreatePaymentInput {
  bookingId: string;
  amount: number;
  platformFee: number;
  chefAmount: number;
  paymentMethod: PaymentMethod;
  razorpayOrderId?: string;
  stripePaymentIntentId?: string;
}

export interface PaymentFilterParams extends PaginationParams {
  status?: PaymentStatus;
  paymentMethod?: PaymentMethod;
}

/** Payment with the owning booking's participants, used to authorize access by ID. */
export type PaymentDetail = Prisma.PaymentGetPayload<{
  include: {
    booking: {
      include: {
        user: { select: { id: true; name: true; email: true } };
        chef: { select: { id: true; name: true; email: true } };
      };
    };
  };
}>;

// ---------------------------------------------------------------------------
// PaymentRepository
// ---------------------------------------------------------------------------

export class PaymentRepository {
  /**
   * Create a new payment record.
   */
  async create(data: CreatePaymentInput): Promise<Payment> {
    return prisma.payment.create({
      data: {
        bookingId: data.bookingId,
        amount: data.amount,
        platformFee: data.platformFee,
        chefAmount: data.chefAmount,
        paymentMethod: data.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        razorpayOrderId: data.razorpayOrderId ?? null,
        stripePaymentIntentId: data.stripePaymentIntentId ?? null,
      },
    });
  }

  /**
   * Find a single payment by its primary key.
   */
  async findById(id: string): Promise<PaymentDetail | null> {
    return prisma.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            chef: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
  }

  /**
   * Find the payment associated with a booking (1:1 relation).
   */
  async findByBookingId(bookingId: string): Promise<Payment | null> {
    return prisma.payment.findUnique({
      where: { bookingId },
    });
  }

  /**
   * Update payment status and optionally attach a gateway transaction ID.
   */
  async updateStatus(
    id: string,
    status: PaymentStatus,
    transactionId?: string,
  ): Promise<Payment> {
    return prisma.payment.update({
      where: { id },
      data: {
        paymentStatus: status,
        ...(transactionId !== undefined && { transactionId }),
      },
    });
  }

  /**
   * Update multiple payment fields atomically (used by releaseToChef / refund).
   */
  async update(id: string, data: Prisma.PaymentUpdateInput): Promise<Payment> {
    return prisma.payment.update({
      where: { id },
      data,
    });
  }

  /**
   * Find all payments belonging to a user (as customer) with pagination.
   */
  async findByUser(
    userId: string,
    params: PaymentFilterParams,
  ): Promise<PaginatedResult<Payment>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.PaymentWhereInput = {
      booking: { userId },
      ...(params.status && { paymentStatus: params.status }),
      ...(params.paymentMethod && { paymentMethod: params.paymentMethod }),
    };

    const [data, total] = await prisma.$transaction([
      prisma.payment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            select: { id: true, agreedPrice: true, bookingStatus: true },
          },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Find all payments in the system (admin use). Supports filtering and pagination.
   */
  async findAll(params: PaymentFilterParams): Promise<PaginatedResult<Payment>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.PaymentWhereInput = {
      ...(params.status && { paymentStatus: params.status }),
      ...(params.paymentMethod && { paymentMethod: params.paymentMethod }),
    };

    const [data, total] = await prisma.$transaction([
      prisma.payment.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          booking: {
            include: {
              user: { select: { id: true, name: true, email: true } },
              chef: { select: { id: true, name: true, email: true } },
            },
          },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }
}

export const paymentRepository = new PaymentRepository();
