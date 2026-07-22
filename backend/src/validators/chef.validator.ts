import { z } from 'zod';
import { AvailabilityStatus } from '@prisma/client';

// ---------------------------------------------------------------------------
// Create chef profile body
// ---------------------------------------------------------------------------

/**
 * Schema for POST /api/v1/chefs/profile
 */
export const createProfileSchema = z.object({
  experienceYears: z
    .number({
      required_error: 'experienceYears is required.',
      invalid_type_error: 'experienceYears must be a number.',
    })
    .int('experienceYears must be a whole number.')
    .min(0, 'experienceYears must be at least 0.')
    .max(60, 'experienceYears must be at most 60.'),

  specialties: z
    .array(
      z
        .string({ invalid_type_error: 'Each specialty must be a string.' })
        .trim()
        .min(1, 'Specialty cannot be an empty string.')
        .max(80, 'Each specialty must be at most 80 characters.'),
      {
        required_error: 'specialties is required.',
        invalid_type_error: 'specialties must be an array.',
      },
    )
    .min(1, 'At least one specialty is required.')
    .max(20, 'At most 20 specialties are allowed.'),

  bio: z
    .string({ invalid_type_error: 'Bio must be a string.' })
    .trim()
    .min(20, 'Bio must be at least 20 characters.')
    .max(1000, 'Bio must be at most 1 000 characters.')
    .optional(),

  hourlyRate: z
    .number({ invalid_type_error: 'hourlyRate must be a number.' })
    .positive('hourlyRate must be a positive number.')
    .max(100_000, 'hourlyRate is unrealistically high.')
    .optional(),

  healthCertificate: z
    .string({ invalid_type_error: 'healthCertificate must be a URL string.' })
    .trim()
    .url('healthCertificate must be a valid URL.')
    .optional(),
});

export type CreateProfileDto = z.infer<typeof createProfileSchema>;

// ---------------------------------------------------------------------------
// Update chef profile body — all fields optional
// ---------------------------------------------------------------------------

/**
 * Schema for PATCH /api/v1/chefs/profile
 */
export const updateProfileSchema = z
  .object({
    experienceYears: z
      .number({ invalid_type_error: 'experienceYears must be a number.' })
      .int('experienceYears must be a whole number.')
      .min(0, 'experienceYears must be at least 0.')
      .max(60, 'experienceYears must be at most 60.')
      .optional(),

    specialties: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Specialty cannot be an empty string.')
          .max(80, 'Each specialty must be at most 80 characters.'),
      )
      .min(1, 'At least one specialty is required.')
      .max(20, 'At most 20 specialties are allowed.')
      .optional(),

    bio: z
      .string({ invalid_type_error: 'Bio must be a string.' })
      .trim()
      .min(20, 'Bio must be at least 20 characters.')
      .max(1000, 'Bio must be at most 1 000 characters.')
      .optional(),

    hourlyRate: z
      .number({ invalid_type_error: 'hourlyRate must be a number.' })
      .positive('hourlyRate must be a positive number.')
      .max(100_000, 'hourlyRate is unrealistically high.')
      .optional(),
  })
  .refine(
    (data) => Object.values(data).some((v) => v !== undefined),
    {
      message: 'At least one field must be provided to update.',
      path: ['experienceYears'],
    },
  );

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

// ---------------------------------------------------------------------------
// Set availability body
// ---------------------------------------------------------------------------

/**
 * Schema for PATCH /api/v1/chefs/availability
 */
export const setAvailabilitySchema = z.object({
  status: z.nativeEnum(AvailabilityStatus, {
    required_error: 'status is required.',
    invalid_type_error: `status must be one of: ${Object.values(AvailabilityStatus).join(', ')}.`,
  }),
});

export type SetAvailabilityDto = z.infer<typeof setAvailabilitySchema>;

// ---------------------------------------------------------------------------
// Reject chef body
// ---------------------------------------------------------------------------

/**
 * Schema for POST /api/v1/chefs/:id/reject
 */
export const rejectChefSchema = z.object({
  reason: z
    .string({ required_error: 'Rejection reason is required.' })
    .trim()
    .min(10, 'Reason must be at least 10 characters.')
    .max(500, 'Reason must be at most 500 characters.'),
});

export type RejectChefDto = z.infer<typeof rejectChefSchema>;

// ---------------------------------------------------------------------------
// Chef search query params
// ---------------------------------------------------------------------------

/**
 * Schema for GET /api/v1/chefs/search (validated against req.query)
 */
export const chefSearchQuerySchema = z.object({
  cuisine: z.string().trim().min(1).optional(),
  minRating: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseFloat(v) : undefined))
    .refine((v) => v === undefined || (v >= 0 && v <= 5), {
      message: 'minRating must be between 0 and 5.',
    }),
  maxBudget: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseFloat(v) : undefined))
    .refine((v) => v === undefined || v > 0, {
      message: 'maxBudget must be a positive number.',
    }),
  city: z.string().trim().min(1).optional(),
  page: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  search: z.string().trim().min(1).optional(),
  sortBy: z.string().trim().min(1).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export type ChefSearchQueryDto = z.infer<typeof chefSearchQuerySchema>;
