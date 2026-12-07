import { Router, Request, Response } from 'express';

// ── Shared routes (used by multiple roles) ────────────────────────────────────
import authRouter        from './shared/auth.routes';
import requestRouter     from './shared/request.routes';
import bookingRouter     from './shared/booking.routes';
import paymentRouter     from './shared/payment.routes';
import reviewRouter      from './shared/review.routes';
import chatRouter        from './shared/chat.routes';
import notificationRouter from './shared/notification.routes';
import walletRouter from './shared/wallet.routes';
import { redactAdminOnlyFields } from '@middleware/redact.middleware';

// ── Role-specific routes ───────────────────────────────────────────────────────
import userRouter  from './user/user.routes';
import chefRouter  from './chef/chef.routes';
import adminRouter from './admin/admin.routes';

const router = Router();

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env['NODE_ENV'] ?? 'development',
  });
});

// ---------------------------------------------------------------------------
// API v1 route groups
// ---------------------------------------------------------------------------

// Shared
router.use('/v1/auth',          authRouter);
router.use('/v1/requests',      requestRouter);
router.use('/v1/bookings',      redactAdminOnlyFields, bookingRouter);
router.use('/v1/payments',      redactAdminOnlyFields, paymentRouter);
router.use('/v1/wallet',        walletRouter);
router.use('/v1/reviews',       reviewRouter);
router.use('/v1/chat',          chatRouter);
router.use('/v1/notifications', notificationRouter);

// Role-specific
router.use('/v1/users',  userRouter);
router.use('/v1/chefs',  chefRouter);
router.use('/v1/admin',  adminRouter);

export default router;
