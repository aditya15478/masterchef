import { Router, Request, Response, NextFunction } from 'express';
import express from 'express';
import { paymentController } from '@controllers/payment.controller';
import { authenticate } from '@middleware/auth.middleware';
import { requireAdmin, requireUser } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import {
  initiateRazorpaySchema,
  verifyRazorpaySchema,
  initiateStripeSchema,
  refundSchema,
} from '@validators/payment.validator';

const router = Router();

// ---------------------------------------------------------------------------
// Razorpay
// ---------------------------------------------------------------------------

/** POST /api/v1/payments/razorpay/initiate — USER only */
router.post(
  '/razorpay/initiate',
  ...requireUser,
  validate(initiateRazorpaySchema),
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.initiateRazorpay(req, res, next),
);

/** POST /api/v1/payments/razorpay/verify — USER only */
router.post(
  '/razorpay/verify',
  ...requireUser,
  validate(verifyRazorpaySchema),
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.verifyRazorpay(req, res, next),
);

// ---------------------------------------------------------------------------
// Stripe
// ---------------------------------------------------------------------------

/** POST /api/v1/payments/stripe/initiate — USER only */
router.post(
  '/stripe/initiate',
  ...requireUser,
  validate(initiateStripeSchema),
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.initiateStripe(req, res, next),
);

/**
 * POST /api/v1/payments/stripe/webhook
 * Raw body required for Stripe signature verification.
 * Must be registered BEFORE the global express.json() middleware applies.
 * Mount this route with express.raw({ type: 'application/json' }) inline.
 */
router.post(
  '/stripe/webhook',
  express.raw({ type: 'application/json' }),
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.stripeWebhook(req, res, next),
);

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

/** GET /api/v1/payments — ADMIN only */
router.get(
  '/',
  ...requireAdmin,
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.getAll(req, res, next),
);

/** GET /api/v1/payments/my — any authenticated user */
router.get(
  '/my',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.getMyPayments(req, res, next),
);

/** GET /api/v1/payments/wallet — any authenticated user */
router.get(
  '/wallet',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.getWallet(req, res, next),
);

/** GET /api/v1/payments/:id — any authenticated user */
router.get(
  '/:id',
  authenticate,
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.getById(req, res, next),
);

/** POST /api/v1/payments/:id/refund — ADMIN only */
router.post(
  '/:id/refund',
  ...requireAdmin,
  validate(refundSchema),
  (req: Request, res: Response, next: NextFunction) =>
    paymentController.refund(req, res, next),
);

export default router;
