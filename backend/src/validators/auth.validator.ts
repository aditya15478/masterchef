import { z } from 'zod';

// ---------------------------------------------------------------------------
// Reusable field schemas
// ---------------------------------------------------------------------------

/**
 * Password rules (enforced on input — never re-validate stored hashes):
 *  - Minimum 8 characters
 *  - At least one uppercase letter
 *  - At least one lowercase letter
 *  - At least one digit
 *  - At least one special character
 */
const passwordSchema = z
  .string({ required_error: 'Password is required.' })
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must not exceed 128 characters.')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.')
  .regex(
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/,
    'Password must contain at least one special character.',
  );

const emailSchema = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Please provide a valid email address.')
  .max(254, 'Email address must not exceed 254 characters.');

const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+?[1-9]\d{6,14}$/,
    'Phone number must be in E.164 format (e.g. +919876543210) with 7–15 digits.',
  )
  .optional();

const nameSchema = z
  .string({ required_error: 'Name is required.' })
  .trim()
  .min(2, 'Name must be at least 2 characters long.')
  .max(100, 'Name must not exceed 100 characters.');

// ---------------------------------------------------------------------------
// Exported Zod schemas
// ---------------------------------------------------------------------------

/**
 * Schema for POST /register
 *
 * Role defaults to USER when omitted so customers can register without
 * specifying a role.  The ADMIN role is intentionally allowed here but
 * should be further restricted at the middleware/controller layer for
 * production deployments.
 */
export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  role: z.enum(['USER', 'CHEF', 'ADMIN'], {
    errorMap: () => ({ message: 'Role must be one of: USER, CHEF, ADMIN.' }),
  }).default('USER'),
});

export type RegisterInput = z.infer<typeof registerSchema>;

// ---------------------------------------------------------------------------

/**
 * Schema for POST /login
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Password is required.' })
    .min(1, 'Password must not be empty.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

// ---------------------------------------------------------------------------

/**
 * Schema for POST /forgot-password
 */
export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// ---------------------------------------------------------------------------

/**
 * Schema for POST /reset-password
 */
export const resetPasswordSchema = z
  .object({
    token: z
      .string({ required_error: 'Reset token is required.' })
      .trim()
      .uuid('Reset token must be a valid UUID.')
      .min(1, 'Reset token must not be empty.'),
    newPassword: passwordSchema,
    confirmPassword: z
      .string({ required_error: 'Password confirmation is required.' })
      .min(1, 'Password confirmation must not be empty.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ---------------------------------------------------------------------------

/**
 * Schema for POST /change-password
 */
export const changePasswordSchema = z
  .object({
    oldPassword: z
      .string({ required_error: 'Current password is required.' })
      .min(1, 'Current password must not be empty.'),
    newPassword: passwordSchema,
    confirmPassword: z
      .string({ required_error: 'Password confirmation is required.' })
      .min(1, 'Password confirmation must not be empty.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New password and confirmation do not match.',
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current password.',
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// ---------------------------------------------------------------------------

/**
 * Schema for POST /refresh-token (body-based fallback for non-browser clients)
 * Browser clients supply the token via the HTTP-only cookie; the body field is
 * optional for API clients that cannot use cookies.
 */
export const refreshTokenSchema = z.object({
  refreshToken: z
    .string()
    .min(1, 'Refresh token must not be empty.')
    .optional(),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
