import { ChatMessage, Prisma, BookingStatus } from '@prisma/client';
import { prisma } from '@config/database';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { getPrismaSkipTake, buildPaginatedResult } from '@utils/pagination.util';

// ---------------------------------------------------------------------------
// Output types
// ---------------------------------------------------------------------------

export interface ConversationSummary {
  bookingId: string;
  otherPartyId: string;
  otherPartyName: string;
  otherPartyImage: string | null;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  dishName: string;
}

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export interface SaveMessageInput {
  bookingId: string;
  senderId: string;
  receiverId: string;
  message: string;
}

// ---------------------------------------------------------------------------
// ChatRepository
// ---------------------------------------------------------------------------

export class ChatRepository {
  /**
   * Persist a new chat message.
   */
  async saveMessage(data: SaveMessageInput): Promise<ChatMessage> {
    return prisma.chatMessage.create({
      data: {
        bookingId: data.bookingId,
        senderId: data.senderId,
        receiverId: data.receiverId,
        message: data.message,
        seen: false,
      },
      include: {
        sender: { select: { id: true, name: true, profileImage: true } },
        receiver: { select: { id: true, name: true, profileImage: true } },
      },
    });
  }

  /**
   * Paginated message history for a booking, ordered oldest-first (chronological).
   */
  async getByBooking(
    bookingId: string,
    params: PaginationParams,
  ): Promise<PaginatedResult<ChatMessage>> {
    const { skip, take } = getPrismaSkipTake(params);

    const where: Prisma.ChatMessageWhereInput = { bookingId };

    const [data, total] = await prisma.$transaction([
      prisma.chatMessage.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'asc' },
        include: {
          sender: { select: { id: true, name: true, profileImage: true } },
        },
      }),
      prisma.chatMessage.count({ where }),
    ]);

    return buildPaginatedResult(data, total, params);
  }

  /**
   * Mark all unread messages in a booking as seen for a specific user (the receiver).
   */
  async markRead(bookingId: string, userId: string): Promise<void> {
    await prisma.chatMessage.updateMany({
      where: {
        bookingId,
        receiverId: userId,
        seen: false,
      },
      data: { seen: true },
    });
  }

  /**
   * Count unread messages across all bookings for a user.
   */
  async getUnreadCount(userId: string): Promise<number> {
    return prisma.chatMessage.count({
      where: {
        receiverId: userId,
        seen: false,
      },
    });
  }

  /**
   * One conversation per confirmed booking the user participates in
   * (as either the customer or the chef), newest activity first.
   */
  async getConversations(userId: string): Promise<ConversationSummary[]> {
    const bookings = await prisma.booking.findMany({
      where: {
        OR: [{ userId }, { chefId: userId }],
        bookingStatus: {
          in: [BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED],
        },
      },
      include: {
        user: { select: { id: true, name: true, profileImage: true } },
        chef: { select: { id: true, name: true, profileImage: true } },
        request: { select: { dishName: true } },
        chatMessages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    const unreadCounts = await prisma.chatMessage.groupBy({
      by: ['bookingId'],
      where: { receiverId: userId, seen: false },
      _count: { _all: true },
    });
    const unreadMap = new Map(unreadCounts.map((u) => [u.bookingId, u._count._all]));

    return bookings
      .map((b): ConversationSummary => {
        const isUser = b.userId === userId;
        const otherParty = isUser ? b.chef : b.user;
        const lastMsg = b.chatMessages[0];

        return {
          bookingId: b.id,
          otherPartyId: otherParty.id,
          otherPartyName: otherParty.name,
          otherPartyImage: otherParty.profileImage,
          lastMessage: lastMsg?.message ?? 'Say hello to get started!',
          lastMessageTime: (lastMsg?.createdAt ?? b.createdAt).toISOString(),
          unreadCount: unreadMap.get(b.id) ?? 0,
          dishName: b.request?.dishName ?? '',
        };
      })
      .sort((a, b) => new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime());
  }
}

export const chatRepository = new ChatRepository();
