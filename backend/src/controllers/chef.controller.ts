import { Response, NextFunction } from 'express';
import { AuthRequest } from '@app-types/index';
import { chefService } from '@services/chef.service';
import { getPaginationParams } from '@utils/pagination.util';
import {
  successResponse,
  paginatedResponse,
} from '@utils/response.util';
import { SUCCESS_MESSAGES } from '@constants/index';
import { AppError } from '@middleware/error.middleware';
import { ChefSearchFilters } from '@repositories/chef.repository';
import { AvailabilityStatus } from '@prisma/client';

// ---------------------------------------------------------------------------
// ChefController
// ---------------------------------------------------------------------------

export class ChefController {
  // -------------------------------------------------------------------------
  // GET / â€” list all chef profiles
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
      // ADMIN sees unapproved / suspended profiles too
      const adminView = req.user?.role === 'ADMIN';
      const approvalStatus = req.query['approvalStatus'] as 'APPROVED' | 'PENDING' | undefined;
      const result = await chefService.getAll(params, adminView, approvalStatus);
      paginatedResponse(res, result, SUCCESS_MESSAGES.CHEFS_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /search â€” filtered chef search (public, but auth still set via route)
  // -------------------------------------------------------------------------

  search = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = req.query as Record<string, string | undefined>;
      const params = getPaginationParams(query);

      const filters: ChefSearchFilters = {};
      if (query['cuisine']) filters.cuisine = query['cuisine'];
      if (query['city']) filters.city = query['city'];
      if (query['minRating']) {
        const v = parseFloat(query['minRating']);
        if (!isNaN(v)) filters.minRating = v;
      }
      if (query['maxBudget']) {
        const v = parseFloat(query['maxBudget']);
        if (!isNaN(v)) filters.maxBudget = v;
      }

      const result = await chefService.search(filters, params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.CHEFS_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /me â€” own profile (CHEF)
  // -------------------------------------------------------------------------

  getMyProfile = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const profile = await chefService.getMyProfile(req.user.userId);
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_PROFILE_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /earnings â€” earnings summary (CHEF)
  // -------------------------------------------------------------------------

  getEarnings = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const earnings = await chefService.getEarnings(req.user.userId);
      successResponse(res, earnings, 'Earnings fetched successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /:id â€” public chef profile by ID
  // -------------------------------------------------------------------------

  getById = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const profile = await chefService.getById(id);
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_PROFILE_FETCHED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /profile â€” create chef profile (CHEF)
  // -------------------------------------------------------------------------

  createProfile = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const profile = await chefService.createProfile(req.user.userId, req.body as {
        experienceYears: number;
        specialties: string[];
        bio?: string;
        hourlyRate?: number;
        healthCertificate?: string;
      });
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_PROFILE_CREATED, 201);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // PATCH /profile â€” update own chef profile (CHEF)
  // -------------------------------------------------------------------------

  updateProfile = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const profile = await chefService.updateProfile(req.user.userId, req.body as {
        experienceYears?: number;
        specialties?: string[];
        bio?: string;
        hourlyRate?: number;
      });
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_PROFILE_UPDATED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // PATCH /availability â€” set availability status (CHEF)
  // -------------------------------------------------------------------------

  setAvailability = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { status } = req.body as { status: AvailabilityStatus };
      const profile = await chefService.setAvailability(req.user.userId, status);
      successResponse(res, profile, 'Availability updated successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /documents â€” upload chef documents (CHEF)
  // -------------------------------------------------------------------------

  uploadDocuments = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const files = req.files as Express.Multer.File[] | undefined;
      if (!files || files.length === 0) {
        throw new AppError('No document files provided.', 400, 'MISSING_FILES');
      }

      const urls = await chefService.uploadDocuments(
        req.user.userId,
        files.map((f) => ({
          buffer: f.buffer,
          originalname: f.originalname,
          mimetype: f.mimetype,
          size: f.size,
        })),
      );

      successResponse(res, { documents: urls }, 'Documents uploaded successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // GET /photos â€” list own dish photos (CHEF)
  // -------------------------------------------------------------------------

  getPhotos = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const photos = await chefService.getPhotos(req.user.userId);
      successResponse(res, { photos }, 'Photos fetched successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /photos â€” upload a dish photo (CHEF)
  // -------------------------------------------------------------------------

  addPhoto = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.file) {
        throw new AppError('No photo file provided.', 400, 'MISSING_FILE');
      }

      const photos = await chefService.addPhoto(req.user.userId, {
        buffer: req.file.buffer,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      successResponse(res, { url: photos[photos.length - 1], photos }, 'Photo uploaded successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // DELETE /photos â€” remove a dish photo (CHEF)
  // -------------------------------------------------------------------------

  deletePhoto = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { url } = req.body as { url: string };
      if (!url) {
        throw new AppError('Photo URL is required.', 400, 'MISSING_URL');
      }

      const photos = await chefService.deletePhoto(req.user.userId, url);
      successResponse(res, { photos }, 'Photo removed successfully.');
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /:id/approve â€” approve a chef (ADMIN)
  // -------------------------------------------------------------------------

  approve = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const profile = await chefService.approve(id);
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_APPROVED);
    } catch (err) {
      next(err);
    }
  };

  // -------------------------------------------------------------------------
  // POST /:id/reject â€” reject a chef (ADMIN)
  // -------------------------------------------------------------------------

  reject = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { id } = req.params as { id: string };
      const { reason } = req.body as { reason: string };
      const profile = await chefService.reject(id, reason);
      successResponse(res, profile, SUCCESS_MESSAGES.CHEF_REJECTED);
    } catch (err) {
      next(err);
    }
  };
}

export const chefController = new ChefController();
