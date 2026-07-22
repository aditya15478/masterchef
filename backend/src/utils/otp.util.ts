import crypto from 'crypto';
import { OTP_EXPIRY_MINUTES } from '@constants/index';

// ---------------------------------------------------------------------------
// OTP Generation
// ---------------------------------------------------------------------------

/**
 * Generate a cryptographically random numeric OTP of the specified length.
 *
 * Uses rejection sampling to eliminate modulo bias.
 * Each digit is independently drawn from [0, 9].
 *
 * @param length Number of digits in the OTP (default: 6)
 * @returns A zero-padded numeric string of the requested length
 */
export function generateOTP(length = 6): string {
  if (length < 4 || length > 10) {
    throw new RangeError('OTP length must be between 4 and 10 digits.');
  }

  let otp = '';
  // Each byte can represent values 0-255. We use rejection sampling:
  // only accept bytes in the range [0, 250) to avoid bias toward 0-5
  // (since 256 % 10 = 6, values 250-255 are discarded).
  const ACCEPT_LIMIT = 250;

  while (otp.length < length) {
    const byte = crypto.randomBytes(1)[0];
    if (byte < ACCEPT_LIMIT) {
      otp += (byte % 10).toString();
    }
  }

  return otp;
}

// ---------------------------------------------------------------------------
// OTP Expiry Check
// ---------------------------------------------------------------------------

/**
 * Determine whether an OTP has expired.
 *
 * Compares the creation timestamp against `Date.now()` using the configured
 * expiry window. Returns `true` if the OTP should be rejected.
 *
 * @param createdAt     The `Date` when the OTP was generated and stored
 * @param expiryMinutes Lifetime of the OTP in minutes (default: OTP_EXPIRY_MINUTES)
 * @returns `true` if the OTP has expired, `false` if it is still valid
 */
export function isOTPExpired(
  createdAt: Date,
  expiryMinutes: number = OTP_EXPIRY_MINUTES,
): boolean {
  const expiryMs = expiryMinutes * 60 * 1_000;
  const elapsedMs = Date.now() - createdAt.getTime();
  return elapsedMs > expiryMs;
}

// ---------------------------------------------------------------------------
// Secure OTP comparison (timing-safe)
// ---------------------------------------------------------------------------

/**
 * Compare two OTP strings in constant time to prevent timing attacks.
 *
 * Pads or truncates to the same length before comparison using
 * `crypto.timingSafeEqual`.
 *
 * @param candidateOtp OTP provided by the user
 * @param storedOtp    OTP retrieved from the data store
 * @returns `true` if both OTPs match exactly
 */
export function verifyOTP(candidateOtp: string, storedOtp: string): boolean {
  // Both must be the same length for timingSafeEqual; mismatch in length
  // is itself a mismatch — return false after the safe comparison to prevent
  // timing leaks on the length check itself.
  const maxLength = Math.max(candidateOtp.length, storedOtp.length);
  const candidateBuf = Buffer.alloc(maxLength, 0);
  const storedBuf = Buffer.alloc(maxLength, 0);

  candidateBuf.write(candidateOtp);
  storedBuf.write(storedOtp);

  const equal = crypto.timingSafeEqual(candidateBuf, storedBuf);
  return equal && candidateOtp.length === storedOtp.length;
}
