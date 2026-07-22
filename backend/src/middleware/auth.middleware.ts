import { Request, Response, NextFunction, RequestHandler } from 'express';
import { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { verifyAccessToken, JwtPayload } from '@config/jwt';

// ---------------------------------------------------------------------------
// Extend Express Request to carry the decoded JWT payload
// ---------------------------------------------------------------------------

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

// ---------------------------------------------------------------------------
// Token extraction helpers
// ---------------------------------------------------------------------------

/**
 * Reads the raw JWT string from:
 *   1. HTTP-only cookie named `accessToken`
 *   2. `Authorization: Bearer <token>` header (fallback for non-browser clients)
 *
 * Returns `null` when neither source provides a token.
 */
function extractToken(req: Request): string | null {
  // Cookie takes precedence — it is the secure, browser-side channel
  const cookieToken = req.cookies?.accessToken as string | undefined;
  if (cookieToken) {
    return cookieToken;
  }

  // Bearer token fallback for API clients (mobile apps, server-to-server)
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length > 0) {
      return bearer;
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// authenticate middleware
// ---------------------------------------------------------------------------

/**
 * Verifies the access token attached to the request and populates `req.user`.
 *
 * Responds with:
 *   - 401 `{ success: false, message: "No token provided" }` when the request
 *     carries no token at all.
 *   - 401 `{ success: false, message: "Token expired" }` on `TokenExpiredError`.
 *   - 401 `{ success: false, message: "Invalid token" }` on any other JWT
 *     verification failure.
 *
 * Must be called before any role-based middleware.
 */
export const authenticate: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const token = extractToken(req);

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'No token provided',
      code: 'MISSING_TOKEN',
    });
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: 'Token expired',
        code: 'TOKEN_EXPIRED',
      });
      return;
    }

    if (err instanceof JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: 'Invalid token',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    // The jwt config wraps errors as plain Error instances — handle those too
    if (err instanceof Error) {
      const msg = err.message.toLowerCase();
      if (msg.includes('expired')) {
        res.status(401).json({
          success: false,
          message: 'Token expired',
          code: 'TOKEN_EXPIRED',
        });
        return;
      }
    }

    res.status(401).json({
      success: false,
      message: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
  }
};
