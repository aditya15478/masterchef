import bcrypt from 'bcryptjs';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** bcrypt work factor. 12 rounds is OWASP-recommended for 2024+. */
const SALT_ROUNDS = 12;

/**
 * Character set for random password generation.
 * Includes upper, lower, digits, and common special characters.
 * Avoids ambiguous characters (0, O, l, 1, I) intentionally.
 */
const PASSWORD_CHARSET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%^&*';

// ---------------------------------------------------------------------------
// Hash / Compare
// ---------------------------------------------------------------------------

/**
 * Hash a plaintext password using bcrypt.
 *
 * @param password Plaintext password to hash
 * @returns bcrypt hash string
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(password, salt);
}

/**
 * Compare a plaintext candidate against a stored bcrypt hash.
 *
 * @param password  Plaintext password supplied by the user
 * @param hash      Stored bcrypt hash from the database
 * @returns `true` if the password matches, `false` otherwise
 */
export async function comparePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ---------------------------------------------------------------------------
// Random password generator
// ---------------------------------------------------------------------------

/**
 * Generate a cryptographically random password of the specified length.
 *
 * Falls back to a simple `Math.random`-based approach only in environments
 * where `crypto.getRandomValues` is unavailable (e.g. very old Node versions).
 * In Node 18+ the global `crypto` object is available.
 *
 * @param length Number of characters in the generated password (default: 16)
 * @returns A random password string
 */
export function generateRandomPassword(length = 16): string {
  if (length < 8) {
    throw new RangeError('Generated passwords must be at least 8 characters long.');
  }

  const charsetLength = PASSWORD_CHARSET.length;
  let password = '';

  // Use Node's crypto module for cryptographic randomness
  const crypto = require('crypto') as typeof import('crypto');
  const randomBytes = crypto.randomBytes(length * 2); // over-allocate, discard biased values

  let byteIndex = 0;

  while (password.length < length) {
    if (byteIndex >= randomBytes.length) {
      // Refill if we exhausted the buffer (extremely rare)
      randomBytes.fill(0);
      crypto.randomFillSync(randomBytes);
      byteIndex = 0;
    }

    const byte = randomBytes[byteIndex++];

    // Rejection sampling: discard bytes that would introduce modulo bias.
    // 256 % charsetLength === 256 - charsetLength * floor(256 / charsetLength)
    const limit = 256 - (256 % charsetLength);
    if (byte < limit) {
      password += PASSWORD_CHARSET[byte % charsetLength];
    }
  }

  return password;
}
