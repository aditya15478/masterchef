import { z } from 'zod';

// ---------------------------------------------------------------------------
// createOfferSchema
// ---------------------------------------------------------------------------

/**
 * Validates the request body for POST /api/v1/bookings/offer.
 * A CHEF submits a price offer against an open cooking request.
 */
export const createOfferSchema = z.object({
  requestId: z
    .string({ required_error: 'Request ID is required.' })
    .uuid('Request ID must be a valid UUID.'),

  agreedPrice: z
    .number({
      required_error: 'Agreed price is required.',
      invalid_type_error: 'Agreed price must be a number.',
    })
    .positive('Agreed price must be a positive number.')
    .max(1_000_000, 'Agreed price cannot exceed 1,000,000.'),
});

export type CreateOfferInput = z.infer<typeof createOfferSchema>;

// ---------------------------------------------------------------------------
// createDirectBookingSchema
// ---------------------------------------------------------------------------

/**
 * Validates the request body for POST /api/v1/bookings/direct.
 * A USER books a specific chef directly; price is platform-calculated.
 */
export const createDirectBookingSchema = z.object({
  chefId: z
    .string({ required_error: 'Chef ID is required.' })
    .uuid('Chef ID must be a valid UUID.'),

  dishName: z
    .string({ required_error: 'Dish name is required.' })
    .min(1, 'Dish name cannot be empty.'),

  cuisine: z
    .string({ required_error: 'Cuisine is required.' })
    .min(1, 'Cuisine cannot be empty.'),

  peopleCount: z
    .number({ required_error: 'People count is required.' })
    .int()
    .min(1, 'At least 1 person required.'),

  date: z
    .string({ required_error: 'Date is required.' }),

  time: z
    .string({ required_error: 'Time is required.' }),

  budget: z
    .number({ required_error: 'Budget is required.' })
    .positive('Budget must be a positive number.')
    .max(1_000_000, 'Budget cannot exceed 1,000,000.'),

  ingredientsList: z.array(z.string()).optional(),
});

export type CreateDirectBookingInput = z.infer<typeof createDirectBookingSchema>;
