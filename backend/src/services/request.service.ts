import { Request as PrismaRequest, RequestStatus, Role } from '@prisma/client';
import { AppError } from '@middleware/error.middleware';
import { HTTP_STATUS, ERROR_MESSAGES } from '@constants/index';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import {
  requestRepository,
  RequestWithUser,
  CreateRequestData,
  UpdateRequestData,
} from '@repositories/request.repository';

// ---------------------------------------------------------------------------
// DTOs
// ---------------------------------------------------------------------------

export interface CreateRequestDto {
  dishName: string;
  cuisine: string;
  peopleCount: number;
  date: Date;
  time: string;
  budget: number;
  ingredientsList?: string[];
}

export interface UpdateRequestDto {
  dishName?: string;
  cuisine?: string;
  peopleCount?: number;
  date?: Date;
  time?: string;
  budget?: number;
  ingredientsList?: string[];
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class RequestService {
  /**
   * Create a new cooking request.
   * Only users with role USER may create requests.
   */
  async create(
    userId: string,
    role: Role,
    dto: CreateRequestDto,
  ): Promise<PrismaRequest> {
    if (role !== Role.USER && role !== Role.ADMIN) {
      throw new AppError(
        'Only customers can create cooking requests.',
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    const data: CreateRequestData = {
      dishName: dto.dishName,
      cuisine: dto.cuisine,
      peopleCount: dto.peopleCount,
      date: dto.date,
      time: dto.time,
      budget: dto.budget,
      ingredientsList: dto.ingredientsList,
    };

    return requestRepository.create(userId, data);
  }

  /**
   * ADMIN â€” retrieve all requests with pagination.
   */
  async getAll(params: PaginationParams): Promise<PaginatedResult<RequestWithUser>> {
    return requestRepository.findAll(params);
  }

  /**
   * CHEF â€” retrieve all open requests available for bidding.
   */
  async getOpen(params: PaginationParams): Promise<PaginatedResult<RequestWithUser>> {
    return requestRepository.findOpen(params);
  }

  /**
   * USER â€” retrieve the calling user's own requests.
   */
  async getMine(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<PrismaRequest>> {
    return requestRepository.findByUser(userId, params);
  }

  /**
   * Retrieve a single request by id.
   * Any authenticated user may call this; sensitive ownership checks are
   * handled at the route level where needed.
   */
  async getById(id: string): Promise<RequestWithUser> {
    const request = await requestRepository.findById(id);

    if (!request) {
      throw new AppError(
        ERROR_MESSAGES.REQUEST_NOT_FOUND,
        HTTP_STATUS.NOT_FOUND,
        'REQUEST_NOT_FOUND',
      );
    }

    return request;
  }

  /**
   * Update mutable fields on a request.
   * Only the request owner may update it.
   * Requests that are no longer OPEN cannot be edited.
   */
  async update(
    userId: string,
    id: string,
    dto: UpdateRequestDto,
    role?: Role,
  ): Promise<PrismaRequest> {
    const existing = await this.getById(id);

    if (existing.userId !== userId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.FORBIDDEN,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (existing.status !== RequestStatus.OPEN) {
      throw new AppError(
        'Only open requests can be edited.',
        HTTP_STATUS.BAD_REQUEST,
        'REQUEST_NOT_EDITABLE',
      );
    }

    const data: UpdateRequestData = {
      dishName: dto.dishName,
      cuisine: dto.cuisine,
      peopleCount: dto.peopleCount,
      date: dto.date,
      time: dto.time,
      budget: dto.budget,
      ingredientsList: dto.ingredientsList,
    };

    return requestRepository.update(id, data);
  }

  /**
   * Cancel a request.
   * Only the owner may cancel, and only when the request is still OPEN.
   */
  async cancel(userId: string, id: string, role?: Role): Promise<PrismaRequest> {
    const existing = await this.getById(id);

    if (existing.userId !== userId && role !== Role.ADMIN) {
      throw new AppError(
        ERROR_MESSAGES.FORBIDDEN,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    if (existing.status === RequestStatus.CANCELLED) {
      throw new AppError(
        ERROR_MESSAGES.REQUEST_ALREADY_CANCELLED,
        HTTP_STATUS.BAD_REQUEST,
        'REQUEST_ALREADY_CANCELLED',
      );
    }

    if (existing.status === RequestStatus.COMPLETED) {
      throw new AppError(
        'Completed requests cannot be cancelled.',
        HTTP_STATUS.BAD_REQUEST,
        'REQUEST_NOT_CANCELLABLE',
      );
    }

    return requestRepository.updateStatus(id, RequestStatus.CANCELLED);
  }

  /**
   * Hard-delete a request.
   * The owner may delete their own OPEN/CANCELLED request; ADMIN may delete any.
   */
  async delete(userId: string, id: string, role: Role): Promise<void> {
    const existing = await this.getById(id);

    const isAdmin = role === Role.ADMIN;
    const isOwner = existing.userId === userId;

    if (!isAdmin && !isOwner) {
      throw new AppError(
        ERROR_MESSAGES.FORBIDDEN,
        HTTP_STATUS.FORBIDDEN,
        'FORBIDDEN',
      );
    }

    // Non-admins may only delete requests that are OPEN or CANCELLED
    if (!isAdmin && !([RequestStatus.OPEN, RequestStatus.CANCELLED] as RequestStatus[]).includes(existing.status)) {
      throw new AppError(
        'Only open or cancelled requests can be deleted.',
        HTTP_STATUS.BAD_REQUEST,
        'REQUEST_NOT_DELETABLE',
      );
    }

    await requestRepository.delete(id);
  }
}

export const requestService = new RequestService();
