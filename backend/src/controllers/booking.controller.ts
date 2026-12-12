import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AuthRequest } from '@app-types/index';
import { bookingService } from '@services/booking.service';
import { getPaginationParams } from '@utils/pagination.util';
import {
  successResponse,
  paginatedResponse,
} from '@utils/response.util';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@constants/index';
import { CreateOfferInput, CreateDirectBookingInput } from '@validators/booking.validator';
import { AppError } from '@middleware/error.middleware';
import { ERROR_MESSAGES } from '@constants/index';

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export class BookingController {
  /**
   * POST /api/v1/bookings/direct
   * Role: USER
   * User books a specific chef directly; price is platform-calculated and fixed.
   */
  async createDirectBooking(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as CreateDirectBookingInput;
      const booking = await bookingService.createDirectBooking(req.user.userId, dto);
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_CREATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/offer
   * Role: CHEF
   * The chef submits a price offer against an open cooking request.
   */
  async createOffer(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = req.body as CreateOfferInput;

      const booking = await bookingService.createOffer(
        req.user.userId,
        dto.requestId,
        dto.agreedPrice,
      );

      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_CREATED, HTTP_STATUS.CREATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/bookings
   * Role: ADMIN
   * List all bookings across the platform.
   */
  async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string | undefined>);
      const result = await bookingService.getAll(params);
      paginatedResponse(res, result, SUCCESS_MESSAGES.BOOKINGS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/bookings/my
   * Role: any authenticated
   * Returns the caller's bookings â€” customer view for USER, job list for CHEF.
   */
  async getMine(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const params = getPaginationParams(req.query as Record<string, string | undefined>);
      const { userId, role } = req.user;
      const perspective = req.query['perspective'] as string | undefined;

      const asChef =
        role === Role.CHEF || (role === Role.ADMIN && perspective === 'CHEF');

      const result = asChef
        ? await bookingService.getByChef(userId, params)
        : await bookingService.getByUser(userId, params);

      paginatedResponse(res, result, SUCCESS_MESSAGES.BOOKINGS_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/bookings/:id
   * Role: any authenticated
   * Participants (customer / chef) and ADMIN may view the full booking detail.
   */
  async getById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.getById(req.params['id'] as string);

      const { userId, role } = req.user;
      const isParticipant = booking.userId === userId || booking.chefId === userId;
      const isAdmin = role === Role.ADMIN;

      if (!isParticipant && !isAdmin) {
        throw new AppError(
          ERROR_MESSAGES.BOOKING_NOT_OWNED,
          HTTP_STATUS.FORBIDDEN,
          'FORBIDDEN',
        );
      }

      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_FETCHED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/:id/accept
   * Role: USER (customer)
   */
  async accept(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.accept(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
      );
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_UPDATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/:id/reject
   * Role: CHEF | ADMIN
   */
  async reject(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.reject(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
      );
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_UPDATED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/:id/cancel
   * Role: any authenticated participant
   */
  async cancel(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const reason =
        typeof req.body?.reason === 'string' ? (req.body.reason as string).slice(0, 500) : undefined;
      const booking = await bookingService.cancel(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
        reason,
      );
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_CANCELLED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/bookings/:id/cancellation-preview
   * Role: any authenticated participant
   * Shows the refund / penalty that would apply if the booking were cancelled now.
   */
  async cancellationPreview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const preview = await bookingService.getCancellationPreview(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
      );
      successResponse(res, preview, 'Cancellation preview');
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/:id/start
   * Role: CHEF
   * Chef indicates they have started cooking.
   */
  async start(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.start(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
      );
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_STARTED);
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/bookings/:id/complete
   * Role: CHEF | ADMIN
   * Chef marks the session as completed, triggering payment release.
   */
  async complete(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const booking = await bookingService.complete(
        req.params['id'] as string,
        req.user.userId,
        req.user.role as Role,
      );
      successResponse(res, booking, SUCCESS_MESSAGES.BOOKING_COMPLETED);
    } catch (err) {
      next(err);
    }
  }
}

export const bookingController = new BookingController();
