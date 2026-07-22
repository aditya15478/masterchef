import { Router, RequestHandler } from 'express';
import { Response, NextFunction } from 'express';
import { userController } from '@controllers/user.controller';
import { authenticate } from '@middleware/auth.middleware';
import { requireAdmin } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { profileImageUpload } from '@middleware/upload.middleware';
import {
  updateProfileSchema,
  addAddressSchema,
  updateAddressSchema,
  notificationPrefsSchema,
} from '@validators/user.validator';
import { AuthRequest } from '@app-types/index';

type ControllerMethod = (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
function handler(fn: ControllerMethod): RequestHandler {
  return (req, res, next) => fn(req as AuthRequest, res, next);
}

// ---------------------------------------------------------------------------
// /api/v1/users
// ---------------------------------------------------------------------------

const router = Router();

// ── Admin-only ──────────────────────────────────────────────────────────────

/**
 * GET /api/v1/users
 * List all users with pagination and optional search.
 * Access: ADMIN
 */
router.get('/', requireAdmin, handler(userController.getAll.bind(userController)));

/**
 * POST /api/v1/users/:id/suspend
 * Suspend a user account.
 * Access: ADMIN
 */
router.post('/:id/suspend', requireAdmin, handler(userController.suspend.bind(userController)));

/**
 * POST /api/v1/users/:id/unsuspend
 * Lift a user suspension.
 * Access: ADMIN
 */
router.post('/:id/unsuspend', requireAdmin, handler(userController.unsuspend.bind(userController)));

// ── Authenticated user ──────────────────────────────────────────────────────

/**
 * GET /api/v1/users/addresses
 * List the authenticated user's saved addresses.
 * Access: any authenticated role
 *
 * NOTE: This route MUST be declared before GET /:id so that
 * "addresses" is not interpreted as a dynamic `:id` segment.
 */
router.get('/addresses', authenticate, handler(userController.getAddresses.bind(userController)));

/**
 * POST /api/v1/users/addresses
 * Save a new address (up to MAX_ADDRESSES_PER_USER).
 * Access: any authenticated role
 */
router.post(
  '/addresses',
  authenticate,
  validate(addAddressSchema),
  handler(userController.addAddress.bind(userController)),
);

/**
 * PATCH /api/v1/users/addresses/:id
 * Update an existing address (ownership enforced in service).
 * Access: any authenticated role
 */
router.patch(
  '/addresses/:id',
  authenticate,
  validate(updateAddressSchema),
  handler(userController.updateAddress.bind(userController)),
);

/**
 * DELETE /api/v1/users/addresses/:id
 * Delete an address (ownership enforced in service).
 * Access: any authenticated role
 */
router.delete('/addresses/:id', authenticate, handler(userController.deleteAddress.bind(userController)));

/**
 * PATCH /api/v1/users/profile
 * Update own profile (name, phone).
 * Access: any authenticated role
 */
router.patch(
  '/profile',
  authenticate,
  validate(updateProfileSchema),
  handler(userController.updateProfile.bind(userController)),
);

/**
 * POST /api/v1/users/profile/image
 * Upload / replace profile picture.
 * Access: any authenticated role
 */
router.post(
  '/profile/image',
  authenticate,
  profileImageUpload,
  handler(userController.uploadProfileImage.bind(userController)),
);

/**
 * GET /api/v1/users/me/notification-prefs
 * Fetch the authenticated user's notification preferences.
 * Access: any authenticated role
 *
 * NOTE: Declared before GET /:id so "me" is not interpreted as a dynamic
 * :id segment.
 */
router.get(
  '/me/notification-prefs',
  authenticate,
  handler(userController.getNotificationPrefs.bind(userController)),
);

/**
 * PUT /api/v1/users/me/notification-prefs
 * Update the authenticated user's notification preferences.
 * Access: any authenticated role
 */
router.put(
  '/me/notification-prefs',
  authenticate,
  validate(notificationPrefsSchema),
  handler(userController.updateNotificationPrefs.bind(userController)),
);

/**
 * GET /api/v1/users/:id
 * Fetch any user's public profile by ID.
 * Access: any authenticated role
 */
router.get('/:id', authenticate, handler(userController.getById.bind(userController)));

/**
 * DELETE /api/v1/users/:id
 * Delete a user account (own or ADMIN).
 * Access: any authenticated role (ownership / role check in service)
 */
router.delete('/:id', authenticate, handler(userController.deleteUser.bind(userController)));

export default router;
