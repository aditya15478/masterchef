// ============================================================
// ChefOnDemand — Shared Frontend Types
// ============================================================

// ── Enums ────────────────────────────────────────────────────

export enum Role {
  ADMIN = 'ADMIN',
  CHEF = 'CHEF',
  USER = 'USER',
}

export enum BookingStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum RequestStatus {
  OPEN = 'OPEN',
  ASSIGNED = 'ASSIGNED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum AvailabilityStatus {
  AVAILABLE = 'AVAILABLE',
  BUSY = 'BUSY',
  OFFLINE = 'OFFLINE',
}

export enum NotificationType {
  BOOKING_REQUEST = 'BOOKING_REQUEST',
  BOOKING_ACCEPTED = 'BOOKING_ACCEPTED',
  BOOKING_REJECTED = 'BOOKING_REJECTED',
  BOOKING_COMPLETED = 'BOOKING_COMPLETED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  PAYMENT_RECEIVED = 'PAYMENT_RECEIVED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  NEW_MESSAGE = 'NEW_MESSAGE',
  NEW_REVIEW = 'NEW_REVIEW',
  SYSTEM = 'SYSTEM',
}

// ── Core Domain Interfaces ────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  profileImage: string | null;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChefProfile {
  id: string;
  userId: string;
  user?: User;
  experienceYears: number;
  specialties: string[];
  documents: string[];
  healthCertificate: string | null;
  availabilityStatus: AvailabilityStatus;
  rating: number;
  reviewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserAddress {
  id: string;
  userId: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  country: string;
}

export interface BookingRequest {
  id: string;
  userId: string;
  user?: User;
  dishName: string;
  cuisine: string;
  peopleCount: number;
  date: string;
  time: string;
  budget: number;
  ingredientsList: string[];
  status: RequestStatus;
  createdAt: string;
}

export interface Booking {
  id: string;
  requestId: string;
  request?: BookingRequest;
  userId: string;
  user?: User;
  chefId: string;
  chef?: User;
  chefProfile?: ChefProfile;
  bookingStatus: BookingStatus;
  agreedPrice: number;
  completionTime: string | null;
  acceptedAt?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: 'USER' | 'CHEF' | 'ADMIN' | null;
  cancellationReason?: string | null;
  cancellationFee?: number | null;
  refundAmount?: number | null;
  payment?: Payment | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  booking?: Booking;
  amount: number;
  platformFee: number;
  chefAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  transactionId: string | null;
  createdAt: string;
}

export interface Review {
  id: string;
  bookingId: string;
  booking?: Booking;
  reviewerId: string;
  reviewer?: User;
  reviewedUserId: string;
  reviewedUser?: User;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  sender?: User;
  receiverId: string;
  receiver?: User;
  message: string;
  seen: boolean;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  createdAt: string;
}

// ── API Helpers ───────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/**
 * Matches the backend's actual paginatedResponse() envelope
 * (backend/src/utils/response.util.ts), which spreads pagination
 * fields onto the root of the payload rather than nesting them.
 */
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  message?: string;
}

// ── Auth ──────────────────────────────────────────────────────

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
}
