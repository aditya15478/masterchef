import { z } from 'zod';

// ---------------------------------------------------------------------------
// Update profile body
// ---------------------------------------------------------------------------

/**
 * Schema for PATCH /api/v1/users/profile
 *
 * Both fields are optional — callers can update name, phone, or both at once.
 * At least one field must be supplied (enforced by the `.refine` clause).
 */
export const updateProfileSchema = z
  .object({
    name: z
      .string({ invalid_type_error: 'Name must be a string.' })
      .trim()
      .min(2, 'Name must be at least 2 characters.')
      .max(100, 'Name must be at most 100 characters.')
      .optional(),

    phone: z
      .string({ invalid_type_error: 'Phone must be a string.' })
      .trim()
      .regex(
        /^\+?[1-9]\d{6,14}$/,
        'Phone must be a valid international number (e.g. +919876543210).',
      )
      .optional()
      .nullable(),
  })
  .refine((data) => data.name !== undefined || data.phone !== undefined, {
    message: 'At least one of name or phone must be provided.',
    path: ['name'],
  });

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

// ---------------------------------------------------------------------------
// Add address body
// ---------------------------------------------------------------------------

/**
 * Schema for POST /api/v1/users/addresses
 */
export const addAddressSchema = z.object({
  address: z
    .string({ required_error: 'Address is required.' })
    .trim()
    .min(5, 'Address must be at least 5 characters.')
    .max(255, 'Address must be at most 255 characters.'),

  city: z
    .string({ required_error: 'City is required.' })
    .trim()
    .min(2, 'City must be at least 2 characters.')
    .max(100, 'City must be at most 100 characters.'),

  state: z
    .string({ required_error: 'State is required.' })
    .trim()
    .min(2, 'State must be at least 2 characters.')
    .max(100, 'State must be at most 100 characters.'),

  country: z
    .string({ required_error: 'Country is required.' })
    .trim()
    .min(2, 'Country must be at least 2 characters.')
    .max(100, 'Country must be at most 100 characters.'),

  latitude: z
    .number({ invalid_type_error: 'Latitude must be a number.' })
    .min(-90, 'Latitude must be between -90 and 90.')
    .max(90, 'Latitude must be between -90 and 90.')
    .optional(),

  longitude: z
    .number({ invalid_type_error: 'Longitude must be a number.' })
    .min(-180, 'Longitude must be between -180 and 180.')
    .max(180, 'Longitude must be between -180 and 180.')
    .optional(),

  isDefault: z
    .boolean({ invalid_type_error: 'isDefault must be a boolean.' })
    .optional()
    .default(false),
});

export type AddAddressDto = z.infer<typeof addAddressSchema>;

// ---------------------------------------------------------------------------
// Update address body — all fields optional
// ---------------------------------------------------------------------------

/**
 * Schema for PATCH /api/v1/users/addresses/:id
 */
export const updateAddressSchema = z
  .object({
    address: z
      .string()
      .trim()
      .min(5, 'Address must be at least 5 characters.')
      .max(255, 'Address must be at most 255 characters.')
      .optional(),

    city: z
      .string()
      .trim()
      .min(2, 'City must be at least 2 characters.')
      .max(100, 'City must be at most 100 characters.')
      .optional(),

    state: z
      .string()
      .trim()
      .min(2, 'State must be at least 2 characters.')
      .max(100, 'State must be at most 100 characters.')
      .optional(),

    country: z
      .string()
      .trim()
      .min(2, 'Country must be at least 2 characters.')
      .max(100, 'Country must be at most 100 characters.')
      .optional(),

    latitude: z
      .number()
      .min(-90, 'Latitude must be between -90 and 90.')
      .max(90, 'Latitude must be between -90 and 90.')
      .optional(),

    longitude: z
      .number()
      .min(-180, 'Longitude must be between -180 and 180.')
      .max(180, 'Longitude must be between -180 and 180.')
      .optional(),

    isDefault: z.boolean().optional(),
  })
  .refine(
    (data) =>
      Object.values(data).some((v) => v !== undefined),
    {
      message: 'At least one field must be provided to update.',
      path: ['address'],
    },
  );

export type UpdateAddressDto = z.infer<typeof updateAddressSchema>;

// ---------------------------------------------------------------------------
// Notification preferences body
// ---------------------------------------------------------------------------

/**
 * Schema for PUT /api/v1/users/me/notification-prefs
 */
export const notificationPrefsSchema = z.object({
  bookingRequests: z.boolean(),
  bookingUpdates: z.boolean(),
  paymentReceived: z.boolean(),
  newMessages: z.boolean(),
  newReviews: z.boolean(),
  marketing: z.boolean(),
});

export type NotificationPrefsDto = z.infer<typeof notificationPrefsSchema>;
