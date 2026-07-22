import { Router } from 'express';
import { authController } from '@controllers/auth.controller';
import { authenticate } from '@middleware/auth.middleware';
import { validate } from '@middleware/validate.middleware';
import { authLimiter } from '@middleware/rateLimit.middleware';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  refreshTokenSchema,
} from '@validators/auth.validator';

// ---------------------------------------------------------------------------
// Auth Router — mounted at /api/v1/auth
// ---------------------------------------------------------------------------

const router = Router();

// ── Public routes (no auth required) ─────────────────────────────────────

/**
 * POST /api/v1/auth/register
 * Create a new user account.
 * Body: { name, email, phone?, password, role? }
 * Returns: { user, accessToken } + sets HTTP-only cookies
 */
router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  authController.register.bind(authController),
);

/**
 * POST /api/v1/auth/login
 * Authenticate with email and password.
 * Body: { email, password }
 * Returns: { user, accessToken } + sets HTTP-only cookies
 */
router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  authController.login.bind(authController),
);

/**
 * POST /api/v1/auth/refresh-token
 * Rotate the refresh token and issue a new access + refresh token pair.
 * The refresh token is read from the HTTP-only cookie; API clients may also
 * pass it in the JSON body as `refreshToken`.
 * Returns: { accessToken } + sets new HTTP-only cookies
 */
router.post(
  '/refresh-token',
  validate(refreshTokenSchema),
  authController.refreshToken.bind(authController),
);

/**
 * POST /api/v1/auth/forgot-password
 * Trigger a password-reset email.
 * Body: { email }
 * Always returns 200 (prevents user enumeration).
 */
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword.bind(authController),
);

/**
 * POST /api/v1/auth/reset-password
 * Consume a password-reset token and set a new password.
 * Body: { token, newPassword, confirmPassword }
 */
router.post(
  '/reset-password',
  authLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword.bind(authController),
);

// ── Protected routes (valid access token required) ────────────────────────

/**
 * POST /api/v1/auth/logout
 * Revoke the current device's refresh token and clear cookies.
 * The refresh token is read from the HTTP-only cookie; API clients may pass
 * it in the JSON body as `refreshToken`.
 */
router.post(
  '/logout',
  authenticate,
  authController.logout.bind(authController),
);

/**
 * POST /api/v1/auth/logout-all
 * Revoke all refresh tokens for the authenticated user (all-device logout).
 */
router.post(
  '/logout-all',
  authenticate,
  authController.logoutAll.bind(authController),
);

/**
 * POST /api/v1/auth/change-password
 * Change the authenticated user's password.
 * Body: { oldPassword, newPassword, confirmPassword }
 * Invalidates all active sessions after success.
 */
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  authController.changePassword.bind(authController),
);

/**
 * GET /api/v1/auth/profile
 * Return the authenticated user's profile (passwordHash excluded).
 */
router.get(
  '/profile',
  authenticate,
  authController.getProfile.bind(authController),
);

export default router;
