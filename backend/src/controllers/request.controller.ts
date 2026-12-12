import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AuthRequest } from '@app-types/index';
import { requestService } from '@services/request.service';
import { getPaginationParams } from '@utils/pagination.util';
import {
  successResponse,
  errorResponse,
  paginatedResponse,
} from '@utils/response.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';
import { CreateRequestInput, UpdateRequestInput } from '@validators/request.validator';

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export class RequestController {
  /**
   * POST /api/v1/requests
   * Role: USER
   */
  async create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as CreateRequestInput;

      const request = await requestService.create(
        req.user.userId,
        req.user.role as Role,
        {
          dishName: dto.dishName,
          cuisine: dto.cuisine,
          peopleCount: dto.peopleCount,
          date: dto.date,
          time: dto.time,
          budget: dto.budget,
          ingredientsList: dto.ingredientsList,
        },
      );

      successResponse(res, request, SUCCESS_MESSAGES.REQUEST_CREATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/requests
   * Role: ADMIN
   */
  async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string | undefined>);
      const result = await requestService.getAll(params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.REQUESTS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/requests/open
   * Role: CHEF
   */
  async getOpen(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string | undefined>);
      const result = await requestService.getOpen(params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.REQUESTS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/requests/my
   * Role: USER | CHEF (returns own requests for USER; CHEF has no requests, returns empty list)
   */
  async getMine(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string | undefined>);
      const result = await requestService.getMine(req.user.userId, params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.REQUESTS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/requests/:id
   * Role: any authenticated
   */
  async getById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const request = await requestService.getById(req.params['id'] as string);
      successResponse(res, request, SUCCESS_MESSAGES.REQUEST_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /api/v1/requests/:id
   * Role: USER (owner only)
   */
  async update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as UpdateRequestInput;
      const id = req.params['id'] as string;

      const request = await requestService.update(
        req.user.userId,
        id,
        dto,
        req.user.role as Role,
      );
      successResponse(res, request, SUCCESS_MESSAGES.REQUEST_UPDATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/requests/:id/cancel
   * Role: USER (owner only)
   * Exposed via the PATCH /:id route with a status field, or as a dedicated action.
   * Here it lives as a separate method called from DELETE to reuse cancellation logic
   * when a user wants to cancel rather than hard-delete.
   */
  async cancel(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const request = await requestService.cancel(
        req.user.userId,
        id,
        req.user.role as Role,
      );
      successResponse(res, request, SUCCESS_MESSAGES.REQUEST_CANCELLED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/v1/requests/:id
   * Role: USER (own OPEN/CANCELLED requests) | ADMIN (any)
   */
  async delete(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      await requestService.delete(req.user.userId, id, req.user.role as Role);
      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (err) {
      next(err);
    }
  }
}

export const requestController = new RequestController();
