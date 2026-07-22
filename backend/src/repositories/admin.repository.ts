import { prisma } from '@config/database';
import { BookingStatus, PaymentStatus, Role } from '@prisma/client';

// ---------------------------------------------------------------------------
// Output shapes
// ---------------------------------------------------------------------------

export interface DashboardStats {
  totalUsers: number;
  totalChefs: number;
  totalBookings: number;
  completedBookings: number;
  pendingBookings: number;
  totalRevenue: number;
  platformRevenue: number;
  totalPayments: number;
  pendingChefApprovals: number;
  activeChefs: number;
  newUsersThisMonth: number;
  newBookingsThisMonth: number;
  revenueThisMonth: number;
}

export interface PendingApproval {
  id: string;
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    createdAt: Date;
  };
  experienceYears: number;
  specialties: string[];
  documents: string[];
  healthCertificate: string | null;
  bio: string | null;
  createdAt: Date;
}

export interface RevenueByPeriod {
  period: string;
  totalAmount: number;
  platformFee: number;
  transactionCount: number;
}

// ---------------------------------------------------------------------------
// AdminRepository
// ---------------------------------------------------------------------------

export class AdminRepository {
  /**
   * Aggregate dashboard statistics across users, bookings and payments.
   */
  async getDashboardStats(): Promise<DashboardStats> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      totalChefs,
      totalBookings,
      completedBookings,
      pendingBookings,
      paymentAgg,
      pendingChefApprovals,
      activeChefs,
      newUsersThisMonth,
      newBookingsThisMonth,
      revenueThisMonthAgg,
    ] = await prisma.$transaction([
      prisma.user.count({ where: { role: Role.USER } }),
      prisma.user.count({ where: { role: Role.CHEF } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { bookingStatus: BookingStatus.COMPLETED } }),
      prisma.booking.count({ where: { bookingStatus: BookingStatus.PENDING } }),
      prisma.payment.aggregate({
        where: { paymentStatus: PaymentStatus.COMPLETED },
        _sum: { amount: true, platformFee: true },
        _count: { id: true },
      }),
      prisma.chefProfile.count({ where: { isApproved: false } }),
      prisma.chefProfile.count({ where: { isApproved: true } }),
      prisma.user.count({
        where: { role: Role.USER, createdAt: { gte: startOfMonth } },
      }),
      prisma.booking.count({
        where: { createdAt: { gte: startOfMonth } },
      }),
      prisma.payment.aggregate({
        where: {
          paymentStatus: PaymentStatus.COMPLETED,
          createdAt: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
    ]);

    return {
      totalUsers,
      totalChefs,
      totalBookings,
      completedBookings,
      pendingBookings,
      totalRevenue: paymentAgg._sum.amount ?? 0,
      platformRevenue: paymentAgg._sum.platformFee ?? 0,
      totalPayments: paymentAgg._count.id,
      pendingChefApprovals,
      activeChefs,
      newUsersThisMonth,
      newBookingsThisMonth,
      revenueThisMonth: revenueThisMonthAgg._sum.amount ?? 0,
    };
  }

  /**
   * List chef profiles that are awaiting admin approval.
   */
  async getPendingApprovals(): Promise<PendingApproval[]> {
    const profiles = await prisma.chefProfile.findMany({
      where: { isApproved: false },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            createdAt: true,
          },
        },
      },
    });

    return profiles as unknown as PendingApproval[];
  }

  /**
   * Aggregate revenue grouped by calendar month for a rolling window.
   *
   * @param months Number of past months to include (default 12)
   */
  async getRevenueByPeriod(months = 12): Promise<RevenueByPeriod[]> {
    const since = new Date();
    since.setMonth(since.getMonth() - months);

    const payments = await prisma.payment.findMany({
      where: {
        paymentStatus: PaymentStatus.COMPLETED,
        createdAt: { gte: since },
      },
      select: {
        amount: true,
        platformFee: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by YYYY-MM
    const grouped = new Map<string, RevenueByPeriod>();

    for (const p of payments) {
      const key = p.createdAt.toISOString().slice(0, 7); // "2024-03"
      const existing = grouped.get(key) ?? {
        period: key,
        totalAmount: 0,
        platformFee: 0,
        transactionCount: 0,
      };

      existing.totalAmount += p.amount;
      existing.platformFee += p.platformFee;
      existing.transactionCount += 1;

      grouped.set(key, existing);
    }

    return Array.from(grouped.values());
  }
}

export const adminRepository = new AdminRepository();
