import { z } from 'zod';

// ---------------------------------------------------------------------------
// Razorpay initiate
// ---------------------------------------------------------------------------

export const initiateRazorpaySchema = z.object({
  bookingId: z.string().uuid('bookingId must be a valid UUID'),
});

// ---------------------------------------------------------------------------
// Razorpay verify + capture
// ---------------------------------------------------------------------------

export const verifyRazorpaySchema = z.object({
  bookingId: z.string().uuid('bookingId must be a valid UUID'),
  razorpayPaymentId: z.string().min(1, 'razorpayPaymentId is required'),
  razorpayOrderId: z.string().min(1, 'razorpayOrderId is required'),
  razorpaySignature: z.string().min(1, 'razorpaySignature is required'),
});

// ---------------------------------------------------------------------------
// Stripe initiate
// ---------------------------------------------------------------------------

export const initiateStripeSchema = z.object({
  bookingId: z.string().uuid('bookingId must be a valid UUID'),
});

// ---------------------------------------------------------------------------
// Refund (admin)
// ---------------------------------------------------------------------------

export const refundSchema = z.object({
  reason: z
    .string()
    .min(5, 'Refund reason must be at least 5 characters')
    .max(500, 'Refund reason must not exceed 500 characters')
    .optional()
    .default('Admin initiated refund'),
});

// ---------------------------------------------------------------------------
// Exported inferred types
// ---------------------------------------------------------------------------

export type InitiateRazorpayDto = z.infer<typeof initiateRazorpaySchema>;
export type VerifyRazorpayDto = z.infer<typeof verifyRazorpaySchema>;
export type InitiateStripeDto = z.infer<typeof initiateStripeSchema>;
export type RefundDto = z.infer<typeof refundSchema>;
