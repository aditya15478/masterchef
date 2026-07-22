import { User, Payment } from '@prisma/client';
import { prisma } from '@config/database';
import { logger } from '@config/logger';
import {
  adminRepository,
  DashboardStats,
  PendingApproval,
  RevenueByPeriod,
} from '@repositories/admin.repository';
import { paymentRepository, PaymentFilterParams } from '@repositories/payment.repository';
import { PaginatedResult } from '@app-types/index';
import { emitToUser } from '@websocket/index';
import { NotificationType } from '@prisma/client';

// ---------------------------------------------------------------------------
// AdminService
// ---------------------------------------------------------------------------

export class AdminService {
  /**
   * Get aggregated dashboard statistics.
   */
  async getStats(): Promise<DashboardStats> {
    return adminRepository.getDashboardStats();
  }

  /**
   * Get list of chef profiles awaiting approval.
   */
  async getPending(): Promise<PendingApproval[]> {
    return adminRepository.getPendingApprovals();
  }

  /**
   * Approve a chef profile by the chef's userId.
   */
  async approveChef(chefUserId: string): Promise<void> {
    const profile = await prisma.chefProfile.findUnique({
      where: { userId: chefUserId },
      select: { id: true, isApproved: true },
    });

    if (!profile) {
      throw Object.assign(new Error('Chef profile not found'), { statusCode: 404 });
    }

    if (profile.isApproved) {
      throw Object.assign(new Error('Chef is already approved'), { statusCode: 409 });
    }

    await prisma.chefProfile.update({
      where: { userId: chefUserId },
      data: { isApproved: true },
    });

    // Notify the chef
    await this.createNotification(chefUserId, NotificationType.CHEF_APPROVED,
      'Your chef profile has been approved. You can now accept bookings.');

    logger.info('[AdminService] Chef approved', { chefUserId });
  }

  /**
   * Reject a chef profile application.
   */
  async rejectChef(chefUserId: string, reason: string): Promise<void> {
    const profile = await prisma.chefProfile.findUnique({
      where: { userId: chefUserId },
      select: { id: true },
    });

    if (!profile) {
      throw Object.assign(new Error('Chef profile not found'), { statusCode: 404 });
    }

    // Soft-reject: keep the profile but mark as not approved
    await prisma.chefProfile.update({
      where: { userId: chefUserId },
      data: { isApproved: false },
    });

    await this.createNotification(chefUserId, NotificationType.CHEF_REJECTED,
      `Your chef profile application was not approved. Reason: ${reason}`);

    logger.info('[AdminService] Chef rejected', { chefUserId, reason });
  }

  /**
   * Suspend a user account.
   */
  async suspendUser(userId: string, reason: string): Promise<User> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }

    if (user.isSuspended) {
      throw Object.assign(new Error('User is already suspended'), { statusCode: 409 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isSuspended: true },
    });

    logger.info('[AdminService] User suspended', { userId, reason });

    return updated;
  }

  /**
   * Reinstate a suspended user account.
   */
  async unsuspendUser(userId: string): Promise<User> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }

    if (!user.isSuspended) {
      throw Object.assign(new Error('User is not currently suspended'), { statusCode: 409 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isSuspended: false },
    });

    logger.info('[AdminService] User unsuspended', { userId });

    return updated;
  }

  /**
   * Revenue aggregated by calendar month.
   *
   * @param period Number of past months (default 12)
   */
  async getRevenue(period = 12): Promise<RevenueByPeriod[]> {
    return adminRepository.getRevenueByPeriod(period);
  }

  /**
   * Paginated list of all payment transactions.
   */
  async getTransactions(params: PaymentFilterParams): Promise<PaginatedResult<Payment>> {
    return paymentRepository.findAll(params);
  }

  /**
   * Fetch the most recent bookings, including basic request, user and chef info.
   *
   * @param limit Maximum number of bookings to return (default 10)
   */
  async getRecentBookings(limit = 10) {
    return prisma.booking.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        request: {
          select: { dishName: true, cuisine: true },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
        chef: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  /**
   * Return a paginated activity feed built from recent bookings and completed
   * payments, sorted by date descending.
   */
  async getActivityFeed(params: { page?: number; limit?: number } = {}): Promise<{
    data: Array<{
      id: string;
      type: string;
      message: string;
      userId: string;
      userName: string;
      createdAt: Date;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;

    // Cap the source queries so the feed can't degrade into a full-table scan
    // as platform history grows. Recent-activity feeds don't need exact
    // lifetime totals — the most recent SOURCE_FETCH_LIMIT of each kind is
    // more than enough to cover any page a caller would realistically browse.
    const SOURCE_FETCH_LIMIT = 200;

    // Fetch recent bookings
    const bookings = await prisma.booking.findMany({
      take: SOURCE_FETCH_LIMIT,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true } },
        request: { select: { dishName: true } },
      },
    });

    // Fetch completed payments
    const payments = await prisma.payment.findMany({
      take: SOURCE_FETCH_LIMIT,
      where: { paymentStatus: 'COMPLETED' },
      orderBy: { createdAt: 'desc' },
      include: {
        booking: {
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });

    // Map bookings to activity items
    const bookingActivities = bookings.map((b) => ({
      id: `booking-${b.id}`,
      type: 'BOOKING',
      message: `New booking created${b.request?.dishName ? ` for "${b.request.dishName}"` : ''}`,
      userId: b.user?.id ?? '',
      userName: b.user?.name ?? 'Unknown',
      createdAt: b.createdAt,
    }));

    // Map payments to activity items
    const paymentActivities = payments.map((p) => ({
      id: `payment-${p.id}`,
      type: 'PAYMENT',
      message: `Payment of ${p.amount} completed`,
      userId: p.booking.user?.id ?? '',
      userName: p.booking.user?.name ?? 'Unknown',
      createdAt: p.createdAt,
    }));

    // Merge and sort descending by date
    const all = [...bookingActivities, ...paymentActivities].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );

    const total = all.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const data = all.slice(offset, offset + limit);

    return { data, total, page, limit, totalPages };
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async createNotification(
    userId: string,
    type: NotificationType,
    message: string,
  ): Promise<void> {
    try {
      const notification = await prisma.notification.create({
        data: { userId, type, message, isRead: false },
      });

      emitToUser(userId, 'notification:new', {
        id: notification.id,
        type: notification.type,
        message: notification.message,
        isRead: notification.isRead,
        createdAt: notification.createdAt.toISOString(),
      });
    } catch (err) {
      logger.error('[AdminService] Failed to create notification', { userId, error: err });
    }
  }
}

export const adminService = new AdminService();
