import { Booking, BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { buildPaginatedResult, getPrismaSkipTake } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Full booking detail including all related entities needed by the service layer. */
export type BookingDetail = Prisma.BookingGetPayload<{
  include: {
    request: true;
    user: {
      select: {
        id: true;
        name: true;
        email: true;
        profileImage: true;
        phone: true;
      };
    };
    chef: {
      select: {
        id: true;
        name: true;
        email: true;
        profileImage: true;
        phone: true;
        chefProfile: {
          select: {
            rating: true;
            reviewsCount: true;
            specialties: true;
            experienceYears: true;
          };
        };
      };
    };
    payment: true;
    chatMessages: {
      orderBy: { createdAt: 'asc' };
      take: 50;
    };
  };
}>;

/** Lightweight booking list item returned by paginated queries. */
export type BookingListItem = Prisma.BookingGetPayload<{
  include: {
    request: {
      select: {
        id: true;
        userId: true;
        dishName: true;
        cuisine: true;
        peopleCount: true;
        date: true;
        time: true;
        budget: true;
        ingredientsList: true;
        status: true;
        createdAt: true;
      };
    };
    user: {
      select: { id: true; name: true; email: true; profileImage: true };
    };
    chef: {
      select: { id: true; name: true; email: true; profileImage: true };
    };
    payment: {
      select: { paymentStatus: true; amount: true };
    };
  };
}>;

export interface CreateBookingData {
  requestId: string;
  userId: string;
  chefId: string;
  agreedPrice: number;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class BookingRepository {
  /**
   * Create a new booking record with PENDING status.
   */
  async create(data: CreateBookingData): Promise<Booking> {
    return prisma.booking.create({
      data: {
        requestId: data.requestId,
        userId: data.userId,
        chefId: data.chefId,
        agreedPrice: data.agreedPrice,
        bookingStatus: BookingStatus.PENDING,
      },
    });
  }

  /**
   * Retrieve a full booking with all related entities.
   * Returns `null` when not found.
   */
  async findById(id: string): Promise<BookingDetail | null> {
    return prisma.booking.findUnique({
      where: { id },
      include: {
        request: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            phone: true,
          },
        },
        chef: {
          select: {
            id: true,
            name: true,
            email: true,
            profileImage: true,
            phone: true,
            chefProfile: {
              select: {
                rating: true,
                reviewsCount: true,
                specialties: true,
                experienceYears: true,
              },
            },
          },
        },
        payment: true,
        chatMessages: {
          orderBy: { createdAt: 'asc' },
          take: 50,
        },
      },
    });
  }

  /**
   * Paginated list of bookings where the authenticated user is the customer.
   */
  async findByUser(
    userId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<BookingListItem>> {
    const { skip, take } = getPrismaSkipTake(params);
    const where: Prisma.BookingWhereInput = {
      userId,
      ...(params.status && params.status in BookingStatus
        ? { bookingStatus: params.status as BookingStatus }
        : {}),
    };
    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        skip,
        take,
        orderBy,
        include: this.listInclude(),
      }),
      prisma.booking.count({ where }),
    ]);

    return buildPaginatedResult(data as BookingListItem[], total, params);
  }

  /**
   * Paginated list of bookings assigned to a chef (by chef user id).
   */
  async findByChef(
    chefId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<BookingListItem>> {
    const { skip, take } = getPrismaSkipTake(params);
    const where: Prisma.BookingWhereInput = {
      chefId,
      ...(params.status && params.status in BookingStatus
        ? { bookingStatus: params.status as BookingStatus }
        : {}),
    };
    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        skip,
        take,
        orderBy,
        include: this.listInclude(),
      }),
      prisma.booking.count({ where }),
    ]);

    return buildPaginatedResult(data as BookingListItem[], total, params);
  }

  /**
   * ADMIN â€” retrieve all bookings with pagination.
   */
  async findAll(params: PaginationParams): Promise<PaginatedResult<BookingListItem>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.BookingWhereInput = params.search
      ? {
          OR: [
            { request: { dishName: { contains: params.search, mode: 'insensitive' } } },
            { request: { cuisine: { contains: params.search, mode: 'insensitive' } } },
            { user: { name: { contains: params.search, mode: 'insensitive' } } },
            { chef: { name: { contains: params.search, mode: 'insensitive' } } },
          ],
        }
      : {};

    const orderBy = this.buildOrderBy(params);

    const [data, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        skip,
        take,
        orderBy,
        include: this.listInclude(),
      }),
      prisma.booking.count({ where }),
    ]);

    return buildPaginatedResult(data as BookingListItem[], total, params);
  }

  /**
   * Transition a booking to a new status, optionally recording completion time.
   */
  async updateStatus(id: string, status: BookingStatus): Promise<Booking> {
    return prisma.booking.update({
      where: { id },
      data: {
        bookingStatus: status,
        ...(status === BookingStatus.COMPLETED && { completionTime: new Date() }),
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private listInclude() {
    return {
      request: {
        select: {
          id: true,
          userId: true,
          dishName: true,
          cuisine: true,
          peopleCount: true,
          date: true,
          time: true,
          budget: true,
          ingredientsList: true,
          status: true,
          createdAt: true,
        },
      },
      user: {
        select: { id: true, name: true, email: true, profileImage: true },
      },
      chef: {
        select: { id: true, name: true, email: true, profileImage: true },
      },
      payment: {
        select: { paymentStatus: true, amount: true },
      },
    } as const;
  }

  private buildOrderBy(
    params: PaginationParams,
  ): Prisma.BookingOrderByWithRelationInput {
    const ALLOWED_SORT_FIELDS: ReadonlyArray<string> = [
      'createdAt',
      'agreedPrice',
      'bookingStatus',
      'completionTime',
    ];

    const field =
      params.sortBy && ALLOWED_SORT_FIELDS.includes(params.sortBy)
        ? params.sortBy
        : 'createdAt';

    const order: Prisma.SortOrder = params.sortOrder === 'asc' ? 'asc' : 'desc';

    return { [field]: order } as Prisma.BookingOrderByWithRelationInput;
  }
}

export const bookingRepository = new BookingRepository();
