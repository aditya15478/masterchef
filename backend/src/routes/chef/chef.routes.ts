import { Router, RequestHandler } from 'express';
import { Response, NextFunction } from 'express';
import { chefController } from '@controllers/chef.controller';
import { authenticate } from '@middleware/auth.middleware';
import { requireAdmin, requireChef } from '@middleware/rbac.middleware';
import { validate } from '@middleware/validate.middleware';
import { documentUpload, photoUpload } from '@middleware/upload.middleware';
import {
  createProfileSchema,
  updateProfileSchema,
  setAvailabilitySchema,
  rejectChefSchema,
  chefSearchQuerySchema,
} from '@validators/chef.validator';
import { AuthRequest } from '@app-types/index';

type ControllerMethod = (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
function handler(fn: ControllerMethod): RequestHandler {
  return (req, res, next) => fn(req as AuthRequest, res, next);
}

// ---------------------------------------------------------------------------
// /api/v1/chefs
// ---------------------------------------------------------------------------

const router = Router();

// ── Static named routes (must come before /:id param routes) ────────────────

/**
 * GET /api/v1/chefs/search
 * Filter chefs by cuisine, rating, budget, and city.
 * Access: public (no auth required) — uses authenticate as optional
 *
 * We call authenticate directly (not requireRole) so unauthenticated users
 * can also browse the search results.  The controller reads req.user?.role
 * defensively.
 */
router.get(
  '/search',
  validate(chefSearchQuerySchema, 'query'),
  handler(chefController.search.bind(chefController)),
);

/**
 * GET /api/v1/chefs/me
 * Fetch the authenticated chef's own profile.
 * Access: CHEF
 */
router.get('/me', requireChef, handler(chefController.getMyProfile.bind(chefController)));

/**
 * GET /api/v1/chefs/earnings
 * Earnings summary for the authenticated chef.
 * Access: CHEF
 *
 * NOTE: must be declared before /:id to prevent "earnings" being
 * interpreted as a dynamic segment.
 */
router.get('/earnings', requireChef, handler(chefController.getEarnings.bind(chefController)));

/**
 * POST /api/v1/chefs/profile
 * Create a new chef profile for the authenticated CHEF user.
 * Access: CHEF
 */
router.post(
  '/profile',
  requireChef,
  validate(createProfileSchema),
  handler(chefController.createProfile.bind(chefController)),
);

/**
 * PATCH /api/v1/chefs/profile
 * Update the authenticated chef's profile.
 * Access: CHEF
 */
router.patch(
  '/profile',
  requireChef,
  validate(updateProfileSchema),
  handler(chefController.updateProfile.bind(chefController)),
);

/**
 * PATCH /api/v1/chefs/availability
 * Set availability status (AVAILABLE | BUSY | OFFLINE).
 * Access: CHEF
 */
router.patch(
  '/availability',
  requireChef,
  validate(setAvailabilitySchema),
  handler(chefController.setAvailability.bind(chefController)),
);

/**
 * POST /api/v1/chefs/documents
 * Upload up to 5 certification documents.
 * Access: CHEF
 */
router.post(
  '/documents',
  requireChef,
  documentUpload,
  handler(chefController.uploadDocuments.bind(chefController)),
);

/**
 * GET /api/v1/chefs/photos
 * List the authenticated chef's dish photo gallery.
 * Access: CHEF
 */
router.get('/photos', requireChef, handler(chefController.getPhotos.bind(chefController)));

/**
 * POST /api/v1/chefs/photos
 * Upload a single dish photo.
 * Access: CHEF
 */
router.post(
  '/photos',
  requireChef,
  photoUpload,
  handler(chefController.addPhoto.bind(chefController)),
);

/**
 * DELETE /api/v1/chefs/photos
 * Remove a dish photo by URL.
 * Access: CHEF
 */
router.delete('/photos', requireChef, handler(chefController.deletePhoto.bind(chefController)));

// ── Paginated list (public, but authenticate-aware) ─────────────────────────

/**
 * GET /api/v1/chefs
 * Paginated list of all chef profiles.
 * Access: any authenticated role (ADMIN gets full view; others see approved only)
 */
router.get('/', authenticate, handler(chefController.getAll.bind(chefController)));

// ── Dynamic /:id routes ──────────────────────────────────────────────────────

/**
 * GET /api/v1/chefs/:id
 * Fetch a public chef profile by ChefProfile ID.
 * Access: any authenticated role
 */
router.get('/:id', authenticate, handler(chefController.getById.bind(chefController)));

/**
 * POST /api/v1/chefs/:id/approve
 * Approve a pending chef profile.
 * Access: ADMIN
 */
router.post('/:id/approve', requireAdmin, handler(chefController.approve.bind(chefController)));

/**
 * POST /api/v1/chefs/:id/reject
 * Reject a pending chef profile with a reason.
 * Access: ADMIN
 */
router.post(
  '/:id/reject',
  requireAdmin,
  validate(rejectChefSchema),
  handler(chefController.reject.bind(chefController)),
);

export default router;
