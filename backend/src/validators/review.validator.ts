import { z } from 'zod';

// ---------------------------------------------------------------------------
// Create review
// ---------------------------------------------------------------------------

export const createReviewSchema = z.object({
  bookingId: z.string().uuid('bookingId must be a valid UUID'),
  rating: z
    .number({ required_error: 'rating is required', invalid_type_error: 'rating must be a number' })
    .int('rating must be a whole number')
    .min(1, 'rating must be at least 1')
    .max(5, 'rating must not exceed 5'),
  comment: z
    .string()
    .max(1000, 'comment must not exceed 1000 characters')
    .optional(),
});

// ---------------------------------------------------------------------------
// Exported inferred types
// ---------------------------------------------------------------------------

export type CreateReviewDto = z.infer<typeof createReviewSchema>;
