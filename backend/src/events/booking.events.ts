import { NotificationType } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import { eventBus, EVENTS } from '@events/index';
import { emitNotification } from '@websocket/handlers/notification.handler';

// ---------------------------------------------------------------------------
// Payload shapes
// ---------------------------------------------------------------------------

export interface BookingEventPayload {
  bookingId: string;
  userId: string;
  chefId: string;
  dishName?: string;
  agreedPrice?: number;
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
    logger.error('[BookingEvents] Failed to create notification', { userId, type, error: err });
  }
}

// ---------------------------------------------------------------------------
// Register booking event listeners
// ---------------------------------------------------------------------------

/**
 * Attach all booking-related event listeners to the event bus.
 * Call this once during application startup.
 */
export function registerBookingEventListeners(): void {
  // -------------------------------------------------------------------------
  // BOOKING_ACCEPTED — notify the customer
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.BOOKING_ACCEPTED, async (payload: BookingEventPayload) => {
    logger.info('[BookingEvents] BOOKING_ACCEPTED', { bookingId: payload.bookingId });

    await createAndEmitNotification(
      payload.userId,
      NotificationType.BOOKING_ACCEPTED,
      `Your booking has been accepted by the chef. Get ready for a great meal!`,
    );
  });

  // -------------------------------------------------------------------------
  // BOOKING_REJECTED — notify the customer
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.BOOKING_REJECTED, async (payload: BookingEventPayload) => {
    logger.info('[BookingEvents] BOOKING_REJECTED', { bookingId: payload.bookingId });

    await createAndEmitNotification(
      payload.userId,
      NotificationType.BOOKING_REJECTED,
      `Unfortunately, your booking request was declined. You can find another chef for your request.`,
    );
  });

  // -------------------------------------------------------------------------
  // BOOKING_COMPLETED — notify both customer and chef
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.BOOKING_COMPLETED, async (payload: BookingEventPayload) => {
    logger.info('[BookingEvents] BOOKING_COMPLETED', { bookingId: payload.bookingId });

    // Notify the customer
    await createAndEmitNotification(
      payload.userId,
      NotificationType.BOOKING_COMPLETED,
      `Your booking is complete. We hope you enjoyed the meal! Please leave a review for your chef.`,
    );

    // Notify the chef
    await createAndEmitNotification(
      payload.chefId,
      NotificationType.BOOKING_COMPLETED,
      `Booking completed successfully. Your payment will be processed shortly.`,
    );
  });

  // -------------------------------------------------------------------------
  // BOOKING_STARTED — notify the customer
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.BOOKING_STARTED, async (payload: BookingEventPayload) => {
    logger.info('[BookingEvents] BOOKING_STARTED', { bookingId: payload.bookingId });

    await createAndEmitNotification(
      payload.userId,
      NotificationType.BOOKING_STARTED,
      `Your chef has started preparing your meal. Estimated completion coming soon.`,
    );
  });

  // -------------------------------------------------------------------------
  // BOOKING_CANCELLED — notify the other party
  // -------------------------------------------------------------------------
  eventBus.on(EVENTS.BOOKING_CANCELLED, async (payload: BookingEventPayload & { cancelledBy: string }) => {
    logger.info('[BookingEvents] BOOKING_CANCELLED', { bookingId: payload.bookingId });

    const isCustomer = payload.cancelledBy === payload.userId;
    const recipientId = isCustomer ? payload.chefId : payload.userId;
    const recipientRole = isCustomer ? 'Your customer has' : 'The chef has';

    await createAndEmitNotification(
      recipientId,
      NotificationType.BOOKING_REJECTED,
      `${recipientRole} cancelled the booking.`,
    );
  });

  logger.info('[BookingEvents] Booking event listeners registered');
}
