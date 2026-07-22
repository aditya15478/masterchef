import { Role } from '@prisma/client';
import { config } from '@config/env';

// ---------------------------------------------------------------------------
// HTTP Status Codes
// ---------------------------------------------------------------------------

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export type HttpStatusCode = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];

// ---------------------------------------------------------------------------
// Error Messages
// ---------------------------------------------------------------------------

export const ERROR_MESSAGES = {
  // Auth
  INVALID_CREDENTIALS: 'Invalid email or password.',
  UNAUTHORIZED: 'Authentication required. Please log in.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
  TOKEN_INVALID: 'Invalid token. Please log in again.',
  REFRESH_TOKEN_NOT_FOUND: 'Refresh token not found or already revoked.',
  ACCOUNT_NOT_VERIFIED: 'Please verify your email address before logging in.',
  ACCOUNT_ALREADY_VERIFIED: 'Your account is already verified.',

  // OTP
  OTP_INVALID: 'The OTP you entered is incorrect.',
  OTP_EXPIRED: 'The OTP has expired. Please request a new one.',
  OTP_MAX_ATTEMPTS: 'Too many incorrect OTP attempts. Please request a new one.',

  // Password reset
  RESET_TOKEN_INVALID: 'Password reset link is invalid or has expired.',
  PASSWORDS_DO_NOT_MATCH: 'Passwords do not match.',

  // User
  USER_NOT_FOUND: 'User not found.',
  USER_ALREADY_EXISTS: 'An account with this email already exists.',
  PHONE_ALREADY_EXISTS: 'An account with this phone number already exists.',

  // Chef
  CHEF_PROFILE_NOT_FOUND: 'Chef profile not found.',
  CHEF_PROFILE_ALREADY_EXISTS: 'A chef profile already exists for this user.',
  CHEF_NOT_AVAILABLE: 'This chef is not currently available.',
  CHEF_NOT_APPROVED: 'Chef account is pending approval.',

  // Request
  REQUEST_NOT_FOUND: 'Cooking request not found.',
  REQUEST_ALREADY_ASSIGNED: 'This request has already been assigned to a chef.',
  REQUEST_ALREADY_CANCELLED: 'This request has already been cancelled.',
  REQUEST_NOT_OPEN: 'This request is no longer open for bids.',

  // Booking
  BOOKING_NOT_FOUND: 'Booking not found.',
  BOOKING_ALREADY_EXISTS: 'A booking already exists for this request.',
  BOOKING_INVALID_STATUS_TRANSITION: 'Invalid booking status transition.',
  BOOKING_NOT_OWNED: 'You are not a participant in this booking.',

  // Payment
  PAYMENT_NOT_FOUND: 'Payment record not found.',
  PAYMENT_ALREADY_PROCESSED: 'Payment has already been processed.',
  PAYMENT_FAILED: 'Payment could not be processed. Please try again.',

  // Review
  REVIEW_NOT_FOUND: 'Review not found.',
  REVIEW_ALREADY_EXISTS: 'You have already submitted a review for this booking.',
  REVIEW_BOOKING_NOT_COMPLETED:
    'Reviews can only be submitted after a booking is completed.',

  // Address
  ADDRESS_NOT_FOUND: 'Address not found.',
  ADDRESS_LIMIT_EXCEEDED: 'You have reached the maximum number of saved addresses.',

  // Generic
  VALIDATION_ERROR: 'Validation failed. Please check the provided data.',
  NOT_FOUND: 'The requested resource was not found.',
  INTERNAL_SERVER_ERROR: 'An unexpected error occurred. Please try again later.',
  BAD_REQUEST: 'The request could not be processed due to invalid input.',
  CONFLICT: 'A resource with the same identifier already exists.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait before trying again.',
  FILE_UPLOAD_FAILED: 'File upload failed. Please try again.',
  INVALID_FILE_TYPE: 'Invalid file type. Only images and PDFs are accepted.',
  FILE_TOO_LARGE: 'File size exceeds the allowed limit.',
} as const;

// ---------------------------------------------------------------------------
// Success Messages
// ---------------------------------------------------------------------------

export const SUCCESS_MESSAGES = {
  // Auth
  REGISTER_SUCCESS: 'Account created successfully. Please verify your email.',
  LOGIN_SUCCESS: 'Logged in successfully.',
  LOGOUT_SUCCESS: 'Logged out successfully.',
  TOKEN_REFRESHED: 'Access token refreshed successfully.',
  EMAIL_VERIFIED: 'Email verified successfully.',
  OTP_SENT: 'OTP sent to your email address.',
  PASSWORD_RESET_EMAIL_SENT:
    'If that email is registered, a password reset link has been sent.',
  PASSWORD_RESET_SUCCESS: 'Password reset successfully. Please log in.',
  PASSWORD_CHANGED: 'Password changed successfully.',

  // User
  PROFILE_UPDATED: 'Profile updated successfully.',
  PROFILE_FETCHED: 'Profile fetched successfully.',
  USERS_FETCHED: 'Users fetched successfully.',
  USER_DELETED: 'User deleted successfully.',

  // Chef
  CHEF_PROFILE_CREATED: 'Chef profile created successfully.',
  CHEF_PROFILE_UPDATED: 'Chef profile updated successfully.',
  CHEF_PROFILE_FETCHED: 'Chef profile fetched successfully.',
  CHEFS_FETCHED: 'Chefs fetched successfully.',
  CHEF_APPROVED: 'Chef account approved successfully.',
  CHEF_REJECTED: 'Chef account has been rejected.',

  // Request
  REQUEST_CREATED: 'Cooking request created successfully.',
  REQUEST_UPDATED: 'Request updated successfully.',
  REQUEST_CANCELLED: 'Request cancelled successfully.',
  REQUESTS_FETCHED: 'Requests fetched successfully.',
  REQUEST_FETCHED: 'Request fetched successfully.',

  // Booking
  BOOKING_CREATED: 'Booking confirmed successfully.',
  BOOKING_UPDATED: 'Booking updated successfully.',
  BOOKING_CANCELLED: 'Booking cancelled successfully.',
  BOOKINGS_FETCHED: 'Bookings fetched successfully.',
  BOOKING_FETCHED: 'Booking fetched successfully.',
  BOOKING_STARTED: 'Booking marked as in progress.',
  BOOKING_COMPLETED: 'Booking marked as completed.',

  // Payment
  PAYMENT_INITIATED: 'Payment initiated successfully.',
  PAYMENT_VERIFIED: 'Payment verified successfully.',
  PAYMENT_FETCHED: 'Payment details fetched successfully.',

  // Review
  REVIEW_CREATED: 'Review submitted successfully.',
  REVIEWS_FETCHED: 'Reviews fetched successfully.',

  // Address
  ADDRESS_CREATED: 'Address saved successfully.',
  ADDRESS_UPDATED: 'Address updated successfully.',
  ADDRESS_DELETED: 'Address deleted successfully.',
  ADDRESSES_FETCHED: 'Addresses fetched successfully.',

  // Notification
  NOTIFICATIONS_FETCHED: 'Notifications fetched successfully.',
  NOTIFICATION_MARKED_READ: 'Notification marked as read.',
  ALL_NOTIFICATIONS_MARKED_READ: 'All notifications marked as read.',

  // Chat
  MESSAGES_FETCHED: 'Messages fetched successfully.',
  MESSAGE_SENT: 'Message sent successfully.',

  // Admin
  DASHBOARD_STATS_FETCHED: 'Dashboard statistics fetched successfully.',
} as const;

// ---------------------------------------------------------------------------
// Roles (mirrors Prisma enum for use without importing @prisma/client everywhere)
// ---------------------------------------------------------------------------

export const ROLES: Record<string, Role> = {
  ADMIN: 'ADMIN',
  CHEF: 'CHEF',
  USER: 'USER',
} as const;

// ---------------------------------------------------------------------------
// Redis Key Prefixes
// ---------------------------------------------------------------------------

export const REDIS_KEYS = {
  // User cache: USER_<userId>
  USER_: 'user:',

  // Chef profile cache: CHEF_<userId>
  CHEF_: 'chef:',

  // OTP record: OTP_<email>
  OTP_: 'otp:',

  // Password reset token: RESET_<token>
  RESET_: 'reset:',

  // Refresh token blocklist (after logout/rotation): REVOKED_<jti or token hash>
  REVOKED_TOKEN_: 'revoked:token:',

  // Active socket connections: SOCKET_<userId>
  SOCKET_: 'socket:',

  // Rate limit counter: RATE_<ip>_<route>
  RATE_LIMIT_: 'rate:',

  // Booking cache: BOOKING_<bookingId>
  BOOKING_: 'booking:',

  // Request cache: REQUEST_<requestId>
  REQUEST_: 'request:',

  // Chef availability: CHEF_AVAIL_<chefId>
  CHEF_AVAILABILITY_: 'chef:avail:',

  // Session data (optional server-side state): SESSION_<userId>
  SESSION_: 'session:',
} as const;

// ---------------------------------------------------------------------------
// Platform / Business Constants
// ---------------------------------------------------------------------------

/** Fraction of the agreed price retained as platform commission, driven by PLATFORM_FEE_PERCENT. */
export const PLATFORM_COMMISSION = config.PLATFORM_FEE_PERCENT / 100;

// ---------------------------------------------------------------------------
// Pagination Defaults
// ---------------------------------------------------------------------------

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 100;

// ---------------------------------------------------------------------------
// OTP / Reset Token Expiry
// ---------------------------------------------------------------------------

export const OTP_EXPIRY_MINUTES = 10;
export const RESET_TOKEN_EXPIRY_HOURS = 2;

// ---------------------------------------------------------------------------
// File Upload Limits
// ---------------------------------------------------------------------------

/** Maximum file size for profile images (5 MB in bytes). */
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/** Maximum file size for documents / health certificates (10 MB in bytes). */
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

// ---------------------------------------------------------------------------
// Address Limits
// ---------------------------------------------------------------------------

export const MAX_ADDRESSES_PER_USER = 5;

// ---------------------------------------------------------------------------
// Review Limits
// ---------------------------------------------------------------------------

export const MIN_RATING = 1;
export const MAX_RATING = 5;

// ---------------------------------------------------------------------------
// Cookie Names
// ---------------------------------------------------------------------------

export const COOKIE_NAMES = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
} as const;
