import { Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { userService } from '@services/user.service';
import { getPaginationParams } from '@utils/pagination.util';
import {
  successResponse,
  paginatedResponse,
  errorResponse,
} from '@utils/response.util';
import { SUCCESS_MESSAGES, ERROR_MESSAGES } from '@constants/index';
import { AppError } from '@middleware/error.middleware';

// ---------------------------------------------------------------------------
// UserController
// ---------------------------------------------------------------------------

export class UserController {
  // -------------------------------------------------------------------------
  // GET / â€” list all users (ADMIN)
  // -------------------------------------------------------------------------

  getAll = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const params = getPaginationParams(
        req.query as Record<string, string | undefined>,
      );
      const result = await userService.getAll(params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.USERS_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /:id â€” get user by ID (any authenticated user)
  // -------------------------------------------------------------------------

  getById = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const user = await userService.getById(id);
      successResponse(res, user, SUCCESS_MESSAGES.PROFILE_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // PATCH /profile â€” update own profile
  // -------------------------------------------------------------------------

  updateProfile = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user.userId;
      const updated = await userService.updateProfile(userId, req.body as { name?: string; phone?: string });
      successResponse(res, updated, SUCCESS_MESSAGES.PROFILE_UPDATED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /profile/image â€” upload profile picture
  // -------------------------------------------------------------------------

  uploadProfileImage = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.file) {
        throw new AppError('No image file provided.', 400, 'MISSING_FILE');
      }

      const userId = req.user.userId;
      const url = await userService.uploadProfileImage(userId, {
        buffer: req.file.buffer,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      successResponse(res, { profileImage: url }, 'Profile image uploaded successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // DELETE /:id â€” delete a user account
  // -------------------------------------------------------------------------

  deleteUser = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      await userService.deleteUser(id, req.user.userId, req.user.role);
      successResponse(res, null, SUCCESS_MESSAGES.USER_DELETED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /addresses â€” list own addresses
  // -------------------------------------------------------------------------

  getAddresses = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const addresses = await userService.getAddresses(req.user.userId);
      successResponse(res, addresses, SUCCESS_MESSAGES.ADDRESSES_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /addresses â€” create a new address
  // -------------------------------------------------------------------------

  addAddress = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const address = await userService.addAddress(req.user.userId, req.body as {
        address: string;
        city: string;
        state: string;
        country: string;
        latitude?: number;
        longitude?: number;
        isDefault?: boolean;
      });
      successResponse(res, address, SUCCESS_MESSAGES.ADDRESS_CREATED, 201);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // PATCH /addresses/:id â€” update an address
  // -------------------------------------------------------------------------

  updateAddress = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const address = await userService.updateAddress(
        req.user.userId,
        id,
        req.body as {
          address?: string;
          city?: string;
          state?: string;
          country?: string;
          latitude?: number;
          longitude?: number;
          isDefault?: boolean;
        },
      );
      successResponse(res, address, SUCCESS_MESSAGES.ADDRESS_UPDATED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // DELETE /addresses/:id â€” delete an address
  // -------------------------------------------------------------------------

  deleteAddress = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      await userService.deleteAddress(req.user.userId, id);
      successResponse(res, null, SUCCESS_MESSAGES.ADDRESS_DELETED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /me/notification-prefs â€” fetch own notification preferences
  // -------------------------------------------------------------------------

  getNotificationPrefs = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const prefs = await userService.getNotificationPrefs(req.user.userId);
      successResponse(res, prefs, 'Notification preferences fetched successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // PUT /me/notification-prefs â€” update own notification preferences
  // -------------------------------------------------------------------------

  updateNotificationPrefs = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const prefs = await userService.updateNotificationPrefs(
        req.user.userId,
        req.body as {
          bookingRequests: boolean;
          bookingUpdates: boolean;
          paymentReceived: boolean;
          newMessages: boolean;
          newReviews: boolean;
          marketing: boolean;
        },
      );
      successResponse(res, prefs, 'Notification preferences updated successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /:id/suspend â€” suspend a user (ADMIN)
  // -------------------------------------------------------------------------

  suspend = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const user = await userService.suspend(id);
      successResponse(res, user, 'User suspended successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /:id/unsuspend â€” lift suspension (ADMIN)
  // -------------------------------------------------------------------------

  unsuspend = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const user = await userService.unsuspend(id);
      successResponse(res, user, 'User unsuspended successfully.');
    } catch (err) {
      next(err);
    }
  };
}

export const userController = new UserController();
