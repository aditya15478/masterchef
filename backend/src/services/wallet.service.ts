import { BookingStatus, PaymentMethod, PaymentStatus, Prisma, Role, WalletTxnType } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import { PLATFORM_COMMISSION, HTTP_STATUS } from '@constants/index';
import { AppError } from '@middleware/error.middleware';
import { roundCurrency } from '@utils/money.util';

export const MIN_TOPUP = 10;
export const MAX_TOPUP = 100000;
export const MIN_WITHDRAWAL = 100;

export type TopUpMethod = 'UPI' | 'NETBANKING' | 'CARD';

type Tx = Prisma.TransactionClient;

/** Credit (+) or debit (-) a wallet and write the ledger row. Must run inside a transaction. */
export async function applyWalletChange(
  tx: Tx,
  userId: string,
  amount: number,
  type: WalletTxnType,
  description: string,
  bookingId?: string,
): Promise<number> {
  const user = await tx.user.update({
    where: { id: userId },
    data: { walletBalance: { increment: amount } },
    select: { walletBalance: true },
  });
  await tx.walletTransaction.create({
    data: { userId, bookingId: bookingId ?? null, type, amount, description },
  });
  return roundCurrency(user.walletBalance);
}

const bad = (message: string, code: string, status: number = HTTP_STATUS.BAD_REQUEST) =>
  new AppError(message, status, code);

export class WalletService {
  async getWallet(userId: string) {
    const [user, transactions, bankAccount] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { walletBalance: true } }),
      prisma.walletTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.bankAccount.findUnique({ where: { userId } }),
    ]);
    return {
      balance: roundCurrency(user?.walletBalance ?? 0),
      transactions,
      bankAccount: bankAccount ? maskBank(bankAccount) : null,
    };
  }

  /**
   * Add money to the wallet.
   * NOTE: no live payment gateway is wired to wallet top-ups yet, so this is a
   * simulated instant success (the chosen method is only recorded). Swap the body
   * for a Razorpay order + verify flow when real keys are configured.
   */
  async topUp(userId: string, amount: number, method: TopUpMethod) {
    if (amount < MIN_TOPUP || amount > MAX_TOPUP) {
      throw bad(`Top-up must be between Rs ${MIN_TOPUP} and Rs ${MAX_TOPUP}.`, 'INVALID_AMOUNT');
    }
    const amt = roundCurrency(amount);
    const balance = await prisma.$transaction((tx) =>
      applyWalletChange(tx, userId, amt, WalletTxnType.TOPUP, `Added money via ${method}`),
    );
    logger.info('[WalletService] Top-up', { userId, amount: amt, method });
    return { balance, simulated: true };
  }

  async withdraw(userId: string, amount: number) {
    if (amount < MIN_WITHDRAWAL) {
      throw bad(`Minimum withdrawal is Rs ${MIN_WITHDRAWAL}.`, 'INVALID_AMOUNT');
    }
    const amt = roundCurrency(amount);
    const bank = await prisma.bankAccount.findUnique({ where: { userId } });
    if (!bank) {
      throw bad('Link a bank account before withdrawing.', 'NO_BANK_ACCOUNT');
    }
    const balance = await prisma.$transaction(async (tx) => {
      // Guarded decrement: never overdraw, even under concurrent requests.
      const res = await tx.user.updateMany({
        where: { id: userId, walletBalance: { gte: amt } },
        data: { walletBalance: { decrement: amt } },
      });
      if (res.count === 0) {
        throw bad('Insufficient wallet balance.', 'INSUFFICIENT_WALLET');
      }
      await tx.walletTransaction.create({
        data: {
          userId,
          type: WalletTxnType.WITHDRAWAL,
          amount: -amt,
          description: `Withdrawal to ${bank.bankName} ••${bank.accountNumber.slice(-4)}`,
        },
      });
      const u = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { walletBalance: true } });
      return roundCurrency(u.walletBalance);
    });
    return { balance };
  }

  async saveBankAccount(
    userId: string,
    data: { holderName: string; bankName: string; accountNumber: string; ifsc: string; upiId?: string },
  ) {
    const saved = await prisma.bankAccount.upsert({
      where: { userId },
      create: { userId, ...data, ifsc: data.ifsc.toUpperCase(), upiId: data.upiId || null },
      update: { ...data, ifsc: data.ifsc.toUpperCase(), upiId: data.upiId || null },
    });
    return maskBank(saved);
  }

  async removeBankAccount(userId: string) {
    await prisma.bankAccount.deleteMany({ where: { userId } });
  }

  /**
   * Customer pays for a booking from their wallet (also used to pay at delivery
   * when the chef shows the QR). Funds are held by the platform until the job is
   * completed, then released to the chef (see releaseToChef). If the job is already
   * running or finished, they are released immediately.
   */
  async payBooking(bookingId: string, userId: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { payment: true },
    });
    if (!booking) throw bad('Booking not found', 'NOT_FOUND', HTTP_STATUS.NOT_FOUND);
    if (booking.userId !== userId) throw bad('This booking is not yours.', 'FORBIDDEN', HTTP_STATUS.FORBIDDEN);

    const payable: BookingStatus[] = [
      BookingStatus.PENDING,
      BookingStatus.ACCEPTED,
      BookingStatus.IN_PROGRESS,
      BookingStatus.COMPLETED,
    ];
    if (!payable.includes(booking.bookingStatus)) {
      throw bad('This booking can no longer be paid.', 'INVALID_STATUS');
    }
    if (booking.payment && (booking.payment.paymentStatus === PaymentStatus.COMPLETED ||
        booking.payment.paymentStatus === PaymentStatus.REFUNDED)) {
      throw bad('This booking is already paid.', 'ALREADY_PAID', HTTP_STATUS.CONFLICT);
    }

    const amount = booking.agreedPrice;
    const platformFee = roundCurrency(amount * PLATFORM_COMMISSION);
    const chefAmount = roundCurrency(amount - platformFee);

    await prisma.$transaction(async (tx) => {
      const res = await tx.user.updateMany({
        where: { id: userId, walletBalance: { gte: amount } },
        data: { walletBalance: { decrement: amount } },
      });
      if (res.count === 0) {
        throw bad('Not enough balance in your wallet. Add money and try again.', 'INSUFFICIENT_WALLET');
      }
      await tx.walletTransaction.create({
        data: {
          userId,
          bookingId,
          type: WalletTxnType.BOOKING_PAYMENT,
          amount: -amount,
          description: 'Payment for booking',
        },
      });
      await tx.payment.upsert({
        where: { bookingId },
        create: {
          bookingId,
          amount,
          platformFee,
          chefAmount,
          paymentStatus: PaymentStatus.COMPLETED,
          paymentMethod: PaymentMethod.WALLET,
        },
        update: {
          amount,
          platformFee,
          chefAmount,
          paymentStatus: PaymentStatus.COMPLETED,
          paymentMethod: PaymentMethod.WALLET,
        },
      });
    });

    if (booking.bookingStatus === BookingStatus.IN_PROGRESS || booking.bookingStatus === BookingStatus.COMPLETED) {
      await this.releaseToChef(bookingId);
    }
    return prisma.payment.findUniqueOrThrow({ where: { bookingId } });
  }

  /** Customer picks "pay at delivery". Creates a PENDING cash payment record. */
  async choosePayAtDelivery(bookingId: string, userId: string) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!booking) throw bad('Booking not found', 'NOT_FOUND', HTTP_STATUS.NOT_FOUND);
    if (booking.userId !== userId) throw bad('This booking is not yours.', 'FORBIDDEN', HTTP_STATUS.FORBIDDEN);
    if (booking.payment && booking.payment.paymentStatus !== PaymentStatus.PENDING &&
        booking.payment.paymentStatus !== PaymentStatus.FAILED) {
      throw bad('This booking is already paid.', 'ALREADY_PAID', HTTP_STATUS.CONFLICT);
    }
    const platformFee = roundCurrency(booking.agreedPrice * PLATFORM_COMMISSION);
    return prisma.payment.upsert({
      where: { bookingId },
      create: {
        bookingId,
        amount: booking.agreedPrice,
        platformFee,
        chefAmount: roundCurrency(booking.agreedPrice - platformFee),
        paymentStatus: PaymentStatus.PENDING,
        paymentMethod: PaymentMethod.CASH,
      },
      update: { paymentStatus: PaymentStatus.PENDING, paymentMethod: PaymentMethod.CASH },
    });
  }

  /**
   * Pay-at-delivery, cash route: the chef confirms they collected the cash.
   * The chef keeps the cash, so the platform's commission is debited from their wallet.
   */
  async confirmCashReceived(bookingId: string, chefId: string, role?: Role) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    if (!booking) throw bad('Booking not found', 'NOT_FOUND', HTTP_STATUS.NOT_FOUND);
    if (booking.chefId !== chefId && role !== Role.ADMIN) throw bad('This is not your booking.', 'FORBIDDEN', HTTP_STATUS.FORBIDDEN);
    if (booking.bookingStatus !== BookingStatus.IN_PROGRESS && booking.bookingStatus !== BookingStatus.COMPLETED) {
      throw bad('You can confirm cash once the job has started.', 'INVALID_STATUS');
    }
    const payment = booking.payment;
    if (!payment || payment.paymentMethod !== PaymentMethod.CASH || payment.paymentStatus !== PaymentStatus.PENDING) {
      throw bad('There is no pending pay-at-delivery payment on this booking.', 'NO_PENDING_CASH');
    }
    const fee = payment.platformFee;
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { paymentStatus: PaymentStatus.COMPLETED } });
      if (fee > 0) {
        await applyWalletChange(tx, booking.chefId, -fee, WalletTxnType.PLATFORM_FEE, 'Platform commission on cash booking', bookingId);
      }
    });
    return prisma.payment.findUniqueOrThrow({ where: { bookingId } });
  }

  /**
   * Move a wallet-paid booking's earnings (amount minus commission) into the chef's
   * wallet. Idempotent: does nothing if already released or not wallet-paid.
   */
  async releaseToChef(bookingId: string): Promise<boolean> {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
    const p = booking?.payment;
    if (!booking || !p || p.paymentMethod !== PaymentMethod.WALLET || p.paymentStatus !== PaymentStatus.COMPLETED) {
      return false;
    }
    const already = await prisma.walletTransaction.findFirst({
      where: { bookingId, userId: booking.chefId, type: WalletTxnType.BOOKING_EARNING },
      select: { id: true },
    });
    if (already) return false;
    await prisma.$transaction((tx) =>
      applyWalletChange(tx, booking.chefId, p.chefAmount, WalletTxnType.BOOKING_EARNING, 'Earnings from booking', bookingId),
    );
    return true;
  }
}

function maskBank<T extends { accountNumber: string }>(b: T) {
  return { ...b, accountNumber: `••••${b.accountNumber.slice(-4)}` };
}

export const walletService = new WalletService();
