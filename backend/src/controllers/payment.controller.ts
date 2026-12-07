import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { paymentService } from '@services/payment.service';
import { successResponse, errorResponse, paginatedResponse } from '@utils/response.util';
import { getPaginationParams } from '@utils/pagination.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';
import { logger } from '@config/logger';
import { PaymentStatus, PaymentMethod } from '@prisma/client';

// ---------------------------------------------------------------------------
// PaymentController
// ---------------------------------------------------------------------------

export class PaymentController {
  /**
   * GET /api/v1/payments/wallet
   * Any authenticated user — wallet balance and transaction history.
   */
  async getWallet(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const wallet = await paymentService.getWallet(userId);
      successResponse(res, wallet, 'Wallet fetched');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/razorpay/initiate
   * Authenticated USER â€” create Razorpay order and pending payment record.
   */
  async initiateRazorpay(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { bookingId } = req.body as { bookingId: string };

      const result = await paymentService.initiateRazorpay(bookingId, userId);

      successResponse(res, result, SUCCESS_MESSAGES.PAYMENT_INITIATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/razorpay/verify
   * Authenticated USER â€” verify signature and capture payment.
   */
  async verifyRazorpay(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { bookingId, razorpayPaymentId, razorpayOrderId, razorpaySignature } =
        req.body as {
          bookingId: string;
          razorpayPaymentId: string;
          razorpayOrderId: string;
          razorpaySignature: string;
        };

      const payment = await paymentService.captureRazorpay(bookingId, {
        razorpayPaymentId,
        razorpayOrderId,
        razorpaySignature,
      });

      successResponse(res, payment, SUCCESS_MESSAGES.PAYMENT_VERIFIED, HTTP_STATUS.OK);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/stripe/initiate
   * Authenticated USER â€” create Stripe PaymentIntent and pending payment record.
   */
  async initiateStripe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { bookingId } = req.body as { bookingId: string };

      const result = await paymentService.initiateStripe(bookingId, userId);

      successResponse(res, result, SUCCESS_MESSAGES.PAYMENT_INITIATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/stripe/webhook
   * Stripe server â†’ raw body, no auth middleware.
   */
  async stripeWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const signature = req.headers['stripe-signature'];

      if (!signature || typeof signature !== 'string') {
        errorResponse(res, 'Missing Stripe-Signature header', HTTP_STATUS.BAD_REQUEST);
        return;
      }

      const event = paymentService.constructStripeEvent(
        req.body as Buffer,
        signature,
      );

      await paymentService.handleStripeWebhook(event);

      // Stripe requires a 200 response to acknowledge receipt
      res.status(HTTP_STATUS.OK).json({ received: true });
    } catch (err) {
      logger.error('[PaymentController] Stripe webhook error', { error: err });
      // Return 400 so Stripe retries
      errorResponse(res, 'Webhook verification failed', HTTP_STATUS.BAD_REQUEST);
    }
  }

  /**
   * GET /api/v1/payments
   * ADMIN â€” paginated list of all payments.
   */
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string>);
      const status = req.query['status'] as PaymentStatus | undefined;
      const paymentMethod = req.query['paymentMethod'] as PaymentMethod | undefined;

      const result = await paymentService.getAll({ ...params, status, paymentMethod });

      paginatedResponse(res, result, 'Payments fetched successfully');
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/payments/my
   * Authenticated â€” get the current user's payments.
   */
  async getMyPayments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const params = getPaginationParams(req.query as Record<string, string>);
      const status = req.query['status'] as PaymentStatus | undefined;
      const paymentMethod = req.query['paymentMethod'] as PaymentMethod | undefined;

      const result = await paymentService.getByUser(userId, { ...params, status, paymentMethod });

      paginatedResponse(res, result, SUCCESS_MESSAGES.PAYMENT_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/payments/:id
   * Authenticated â€” get a single payment by ID.
   */
  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { userId, role } = (req as AuthRequest).user;
      const payment = await paymentService.getById(id, { userId, role });

      successResponse(res, payment, SUCCESS_MESSAGES.PAYMENT_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/payments/:id/refund
   * ADMIN â€” issue a refund for a payment.
   */
  async refund(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { reason } = req.body as { reason: string };
      const { userId, role } = (req as AuthRequest).user;

      // id here is the payment ID; we resolve bookingId from payment record
      const payment = await paymentService.getById(id, { userId, role });
      const refunded = await paymentService.refund(payment.bookingId, reason ?? 'Admin initiated refund');

      successResponse(res, refunded, 'Payment refunded successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const paymentController = new PaymentController();
