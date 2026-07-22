import { z } from 'zod';

// ---------------------------------------------------------------------------
// Shared field definitions
// ---------------------------------------------------------------------------

const dishNameField = z
  .string({ required_error: 'Dish name is required.' })
  .trim()
  .min(2, 'Dish name must be at least 2 characters.')
  .max(120, 'Dish name must not exceed 120 characters.');

const cuisineField = z
  .string({ required_error: 'Cuisine is required.' })
  .trim()
  .min(2, 'Cuisine must be at least 2 characters.')
  .max(80, 'Cuisine must not exceed 80 characters.');

const peopleCountField = z
  .number({ required_error: 'People count is required.', invalid_type_error: 'People count must be a number.' })
  .int('People count must be a whole number.')
  .min(1, 'At least 1 person is required.')
  .max(500, 'People count cannot exceed 500.');

const dateField = z
  .string({ required_error: 'Date is required.' })
  .datetime({ message: 'Date must be a valid ISO-8601 date-time string.' })
  .transform((val) => new Date(val))
  .refine((d) => d > new Date(), { message: 'Date must be in the future.' });

const timeField = z
  .string({ required_error: 'Time is required.' })
  .trim()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Time must be in HH:MM (24-hour) format.');

const budgetField = z
  .number({ required_error: 'Budget is required.', invalid_type_error: 'Budget must be a number.' })
  .positive('Budget must be a positive number.')
  .max(1_000_000, 'Budget cannot exceed 1,000,000.');

const ingredientsListField = z
  .array(z.string().trim().min(1, 'Each ingredient must be at least 1 character.'))
  .max(50, 'You may specify up to 50 ingredients.')
  .optional()
  .default([]);

// ---------------------------------------------------------------------------
// createRequestSchema
// ---------------------------------------------------------------------------

/**
 * Validates the request body for POST /api/v1/requests.
 * All fields except `ingredientsList` are required.
 */
export const createRequestSchema = z.object({
  dishName: dishNameField,
  cuisine: cuisineField,
  peopleCount: peopleCountField,
  date: dateField,
  time: timeField,
  budget: budgetField,
  ingredientsList: ingredientsListField,
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

// ---------------------------------------------------------------------------
// updateRequestSchema
// ---------------------------------------------------------------------------

/**
 * Validates the request body for PATCH /api/v1/requests/:id.
 * All fields are optional; at least one must be provided.
 */
export const updateRequestSchema = z
  .object({
    dishName: dishNameField.optional(),
    cuisine: cuisineField.optional(),
    peopleCount: peopleCountField.optional(),
    date: dateField.optional(),
    time: timeField.optional(),
    budget: budgetField.optional(),
    ingredientsList: ingredientsListField,
  })
  .refine(
    (data) =>
      Object.values(data).some(
        (v) => v !== undefined && !(Array.isArray(v) && v.length === 0),
      ),
    { message: 'At least one field must be provided for an update.' },
  );

export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
