import { Role } from '@prisma/client';
import { Request } from 'express';

// ---------------------------------------------------------------------------
// JWT / Auth
// ---------------------------------------------------------------------------

export interface JwtPayload {
  userId: string;
  role: Role;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Express Request enriched with the authenticated user's decoded JWT payload.
 * Used by all protected route handlers and middleware.
 */
export interface AuthRequest extends Request {
  user: JwtPayload;
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export interface PaginationParams {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ---------------------------------------------------------------------------
// API envelope
// ---------------------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown;
}

// ---------------------------------------------------------------------------
// Token pair
// ---------------------------------------------------------------------------

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

// ---------------------------------------------------------------------------
// Booking detail (used in email utils)
// ---------------------------------------------------------------------------

export interface BookingEmailDetails {
  bookingId: string;
  customerName: string;
  chefName: string;
  dishName: string;
  date: string;
  time: string;
  agreedPrice: number;
  address: string;
}

// ---------------------------------------------------------------------------
// Redis sorted / hash value shapes (used in repository layer)
// ---------------------------------------------------------------------------

export interface CachedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  profileImage: string | null;
  isVerified: boolean;
}

export interface OtpRecord {
  otp: string;
  createdAt: string; // ISO string
  attempts: number;
}

export interface ResetTokenRecord {
  token: string;
  userId: string;
  createdAt: string; // ISO string
}
