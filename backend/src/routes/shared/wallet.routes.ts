import { Router, Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { authenticate } from '@middleware/auth.middleware';
import { requireUser, requireChef } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { walletService } from '@services/wallet.service';
import { AuthRequest } from '@app-types/index';
import { successResponse } from '@utils/response.util';

const router = Router();

type H = (req: AuthRequest, res: Response) => Promise<void>;
const h = (fn: H) => (req: Request, res: Response, next: NextFunction) =>
  fn(req as AuthRequest, res).catch(next);

const topUpSchema = z.object({
  amount: z.number().positive().max(100000),
  method: z.enum(['UPI', 'NETBANKING', 'CARD']),
});
const withdrawSchema = z.object({ amount: z.number().positive() });
const bankSchema = z.object({
  holderName: z.string().trim().min(2).max(80),
  bankName: z.string().trim().min(2).max(80),
  accountNumber: z.string().trim().regex(/^\d{9,18}$/, 'Account number must be 9–18 digits'),
  ifsc: z.string().trim().regex(/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/, 'Invalid IFSC code'),
  upiId: z.string().trim().max(80).optional().or(z.literal('')),
});
const bookingIdSchema = z.object({ bookingId: z.string().uuid() });

/** GET /api/v1/wallet — balance, ledger, linked bank account */
router.get('/', authenticate, h(async (req, res) => {
  successResponse(res, await walletService.getWallet(req.user.userId), 'Wallet fetched');
}));

/** POST /api/v1/wallet/topup */
router.post('/topup', authenticate, validate(topUpSchema), h(async (req, res) => {
  const { amount, method } = req.body as z.infer<typeof topUpSchema>;
  successResponse(res, await walletService.topUp(req.user.userId, amount, method), 'Money added to wallet');
}));

/** POST /api/v1/wallet/withdraw */
router.post('/withdraw', authenticate, validate(withdrawSchema), h(async (req, res) => {
  const { amount } = req.body as z.infer<typeof withdrawSchema>;
  successResponse(res, await walletService.withdraw(req.user.userId, amount), 'Withdrawal initiated');
}));

/** PUT /api/v1/wallet/bank-account */
router.put('/bank-account', authenticate, validate(bankSchema), h(async (req, res) => {
  successResponse(res, await walletService.saveBankAccount(req.user.userId, req.body), 'Bank account saved');
}));

/** DELETE /api/v1/wallet/bank-account */
router.delete('/bank-account', authenticate, h(async (req, res) => {
  await walletService.removeBankAccount(req.user.userId);
  successResponse(res, null, 'Bank account removed');
}));

/** POST /api/v1/wallet/pay — customer pays a booking from wallet (also "pay now" at delivery) */
router.post('/pay', ...requireUser, validate(bookingIdSchema), h(async (req, res) => {
  successResponse(res, await walletService.payBooking(req.body.bookingId, req.user.userId), 'Payment successful');
}));

/** POST /api/v1/wallet/pay-at-delivery — customer chooses to pay at delivery */
router.post('/pay-at-delivery', ...requireUser, validate(bookingIdSchema), h(async (req, res) => {
  successResponse(res, await walletService.choosePayAtDelivery(req.body.bookingId, req.user.userId), 'Pay at delivery selected');
}));

/** POST /api/v1/wallet/confirm-cash — chef (or admin) confirms cash collected */
router.post('/confirm-cash', ...requireChef, validate(bookingIdSchema), h(async (req, res) => {
  successResponse(res, await walletService.confirmCashReceived(req.body.bookingId, req.user.userId, req.user.role as Role), 'Cash payment confirmed');
}));

export default router;
