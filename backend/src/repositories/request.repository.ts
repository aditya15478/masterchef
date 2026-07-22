import { Request as PrismaRequest, RequestStatus, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { buildPaginatedResult, getPrismaSkipTake } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type RequestWithUser = Prisma.RequestGetPayload<{
  include: { user: { select: { id: true; name: true; email: true; profileImage: true } } };
}>;

export interface CreateRequestData {
  dishName: string;
  cuisine: string;
  peopleCount: number;
  date: Date;
  time: string;
  budget: number;
  ingredientsList?: string[];
}

export interface UpdateRequestData {
  dishName?: string;
  cuisine?: string;
  peopleCount?: number;
  date?: Date;
  time?: string;
  budget?: number;
  ingredientsList?: string[];
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class RequestRepository {
  /**
   * Persist a new cooking request owned by `userId`.
   */
  async create(userId: string, data: CreateRequestData): Promise<PrismaRequest> {
    return prisma.request.create({
      data: {
        userId,
        dishName: data.dishName,
        cuisine: data.cuisine,
        peopleCount: data.peopleCount,
        date: data.date,
        time: data.time,
        budget: data.budget,
        ingredientsList: data.ingredientsList ?? [],
        status: RequestStatus.OPEN,
      },
    });
  }

  /**
   * Retrieve all requests with their associated user â€” ADMIN view.
   * Supports search on dishName / cuisine and sort on any scalar column.
   */
  async findAll(params: PaginationParams): Promise<PaginatedResult<RequestWithUser>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.RequestWhereInput = {
      ...(params.status && params.status in RequestStatus
        ? { status: params.status as RequestStatus }
        : {}),
      ...(params.search
        ? {
            OR: [
              { dishName: { contains: params.search, mode: 'insensitive' } },
              { cuisine: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.request.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          user: { select: { id: true, name: true, email: true, profileImage: true } },
        },
      }),
      prisma.request.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Find a single request by its primary key.
   * Returns `null` when not found.
   */
  async findById(id: string): Promise<RequestWithUser | null> {
    return prisma.request.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, profileImage: true } },
      },
    });
  }

  /**
   * Paginated list of requests belonging to a specific customer.
   */
  async findByUser(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<PrismaRequest>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.RequestWhereInput = {
      userId,
      ...(params.status && params.status in RequestStatus
        ? { status: params.status as RequestStatus }
        : {}),
      ...(params.search
        ? {
            OR: [
              { dishName: { contains: params.search, mode: 'insensitive' } },
              { cuisine: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.request.findMany({ where, skip, take, orderBy }),
      prisma.request.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Paginated list of requests with status = OPEN â€” visible to CHEFs browsing jobs.
   * Excludes direct-to-chef bookings, which are only ever visible to the chef they target.
   */
  async findOpen(params: PaginationParams): Promise<PaginatedResult<RequestWithUser>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.RequestWhereInput = {
      status: RequestStatus.OPEN,
      isDirectBooking: false,
      ...(params.search
        ? {
            OR: [
              { dishName: { contains: params.search, mode: 'insensitive' } },
              { cuisine: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.request.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          user: { select: { id: true, name: true, email: true, profileImage: true } },
        },
      }),
      prisma.request.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Apply a partial update to a request record.
   */
  async update(id: string, data: UpdateRequestData): Promise<PrismaRequest> {
    return prisma.request.update({
      where: { id },
      data: {
        ...(data.dishName !== undefined && { dishName: data.dishName }),
        ...(data.cuisine !== undefined && { cuisine: data.cuisine }),
        ...(data.peopleCount !== undefined && { peopleCount: data.peopleCount }),
        ...(data.date !== undefined && { date: data.date }),
        ...(data.time !== undefined && { time: data.time }),
        ...(data.budget !== undefined && { budget: data.budget }),
        ...(data.ingredientsList !== undefined && { ingredientsList: data.ingredientsList }),
      },
    });
  }

  /**
   * Transition a request to a new status.
   */
  async updateStatus(id: string, status: RequestStatus): Promise<PrismaRequest> {
    return prisma.request.update({
      where: { id },
      data: { status },
    });
  }

  /**
   * Hard-delete a request record.
   */
  async delete(id: string): Promise<void> {
    await prisma.request.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private buildOrderBy(
    params: PaginationParams,
  ): Prisma.RequestOrderByWithRelationInput {
    const ALLOWED_SORT_FIELDS: ReadonlyArray<string> = [
      'createdAt',
      'date',
      'budget',
      'peopleCount',
      'cuisine',
      'dishName',
    ];

    const field =
      params.sortBy && ALLOWED_SORT_FIELDS.includes(params.sortBy)
        ? params.sortBy
        : 'createdAt';

    const order: Prisma.SortOrder = params.sortOrder === 'asc' ? 'asc' : 'desc';

    return { [field]: order } as Prisma.RequestOrderByWithRelationInput;
  }
}

export const requestRepository = new RequestRepository();
