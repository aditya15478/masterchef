import { EventEmitter } from 'events';
import { logger } from '@config/logger';

// ---------------------------------------------------------------------------
// Event name constants
// ---------------------------------------------------------------------------

export const EVENTS = {
  // Booking lifecycle
  BOOKING_ACCEPTED: 'booking:accepted',
  BOOKING_REJECTED: 'booking:rejected',
  BOOKING_COMPLETED: 'booking:completed',
  BOOKING_CANCELLED: 'booking:cancelled',
  BOOKING_STARTED: 'booking:started',

  // Payment lifecycle
  PAYMENT_COMPLETED: 'payment:completed',
  PAYMENT_REFUNDED: 'payment:refunded',

  // Chef lifecycle
  CHEF_APPROVED: 'chef:approved',
  CHEF_REJECTED: 'chef:rejected',

  // Review
  REVIEW_CREATED: 'review:created',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

// ---------------------------------------------------------------------------
// AppEventEmitter — typed EventEmitter singleton
// ---------------------------------------------------------------------------

class AppEventEmitter extends EventEmitter {
  constructor() {
    super();
    // Increase the default max listeners to avoid spurious warnings on a busy bus
    this.setMaxListeners(50);
  }

  /**
   * Emit an event and log it. Errors thrown by synchronous listeners are caught
   * and logged without crashing the process.
   */
  emitEvent(event: EventName, payload: Record<string, unknown>): void {
    logger.debug(`[EventBus] Emitting event: ${event}`, { payload });

    try {
      this.emit(event, payload);
    } catch (err) {
      logger.error(`[EventBus] Uncaught error in listener for event: ${event}`, { error: err });
    }
  }
}

// Export as a singleton so all modules share the same event bus
export const eventBus = new AppEventEmitter();
