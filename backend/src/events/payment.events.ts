import { NotificationType } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import { eventBus, EVENTS } from '@events/index';
import { emitNotification } from '@websocket/handlers/notification.handler';

// ---------------------------------------------------------------------------
// Payload shapes
// ---------------------------------------------------------------------------

export interface PaymentEventPayload {
  paymentId: string;
  bookingId: string;
  userId: string;
  chefId: string;
  amount: number;
  chefAmount: number;
  platformFee: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function createAndEmitNotification(
  userId: string,
  type: NotificationType,
  message: string,
): Promise<void> {
  try {
    const notification = await prisma.notification.create({
      data: { userId, type, message, isRead: false },
    });
    emitNotification(userId, notification);
  } catch (err) {
    logger.error('[PaymentEvents] Failed to create notification', { userId, type, error: err });
  }
}

// ---------------------------------------------------------------------------
// Register payment event listeners
// ---------------------------------------------------------------------------

/**
 * Attach all payment-related event listeners to the event bus.
 * Call this once during application startup.
 */
export function registerPaymentEventListeners(): void {
  // -------------------------------------------------------------------------
  // PAYMENT_COMPLETED — notify both customer (receipt) and chef (payout info)
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.PAYMENT_COMPLETED, async (payload: PaymentEventPayload) => {
    logger.info('[PaymentEvents] PAYMENT_COMPLETED', {
      paymentId: payload.paymentId,
      bookingId: payload.bookingId,
    });

    const formattedAmount = payload.amount.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    });

    const formattedChefAmount = payload.chefAmount.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    });

    // Notify the customer
    await createAndEmitNotification(
      payload.userId,
      NotificationType.PAYMENT_RECEIVED,
      `Payment of ${formattedAmount} confirmed for your booking. Thank you!`,
    );

    // Notify the chef about their expected payout
    await createAndEmitNotification(
      payload.chefId,
      NotificationType.PAYMENT_RECEIVED,
      `Payment received for your completed booking. Your payout of ${formattedChefAmount} will be processed shortly.`,
    );
  });

  // -------------------------------------------------------------------------
  // PAYMENT_REFUNDED — notify the customer
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.PAYMENT_REFUNDED, async (payload: PaymentEventPayload) => {
    logger.info('[PaymentEvents] PAYMENT_REFUNDED', {
      paymentId: payload.paymentId,
      bookingId: payload.bookingId,
    });

    const formattedAmount = payload.amount.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    });

    await createAndEmitNotification(
      payload.userId,
      NotificationType.PAYMENT_RECEIVED,
      `Your refund of ${formattedAmount} has been processed. It may take 3–5 business days to reflect in your account.`,
    );
  });

  logger.info('[PaymentEvents] Payment event listeners registered');
}
