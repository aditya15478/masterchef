import { Request, Response, NextFunction } from 'express';
import { authService } from '@services/auth.service';
import { setTokenCookies, clearTokenCookies } from '@utils/jwt.util';
import { successResponse, errorResponse } from '@utils/response.util';
import { AuthRequest } from '@app-types/index';
import { HTTP_STATUS, SUCCESS_MESSAGES, ERROR_MESSAGES, COOKIE_NAMES } from '@constants/index';

// ---------------------------------------------------------------------------
// Helper: map service-layer error codes to HTTP status codes
// ---------------------------------------------------------------------------

/**
 * Read a custom `.code` property that the service layer stamps onto errors to
 * signal which HTTP status to use.  Falls back to 500.
 */
function httpStatusForError(err: unknown): number {
  if (err instanceof Error) {
    const code = (err as NodeJS.ErrnoException).code;
    switch (code) {
      case 'CONFLICT':
        return HTTP_STATUS.CONFLICT;
      case 'FORBIDDEN':
        return HTTP_STATUS.FORBIDDEN;
      case 'UNAUTHORIZED':
        return HTTP_STATUS.UNAUTHORIZED;
      case 'NOT_FOUND':
        return HTTP_STATUS.NOT_FOUND;
      default:
        break;
    }

    // Infer from message text for cases where no code is set
    const msg = err.message.toLowerCase();
    if (
      msg.includes('invalid') ||
      msg.includes('incorrect') ||
      msg.includes('not found') ||
      msg.includes('invalid credentials')
    ) {
      return HTTP_STATUS.UNAUTHORIZED;
    }
    if (msg.includes('already exists') || msg.includes('conflict')) {
      return HTTP_STATUS.CONFLICT;
    }
    if (msg.includes('suspended') || msg.includes('forbidden')) {
      return HTTP_STATUS.FORBIDDEN;
    }
    if (msg.includes('expired') || msg.includes('revoked')) {
      return HTTP_STATUS.UNAUTHORIZED;
    }
  }
  return HTTP_STATUS.INTERNAL_SERVER_ERROR;
}

// ---------------------------------------------------------------------------
// AuthController
// ---------------------------------------------------------------------------

export class AuthController {
  // â”€â”€ POST /register â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, phone, password, role } = req.body as {
        name: string;
        email: string;
        phone?: string;
        password: string;
        role: 'USER' | 'CHEF' | 'ADMIN';
      };

      const result = await authService.register({ name, email, phone, password, role });

      setTokenCookies(res, result.accessToken, result.refreshToken);

      successResponse(
        res,
        { user: result.user, accessToken: result.accessToken },
        SUCCESS_MESSAGES.REGISTER_SUCCESS,
        HTTP_STATUS.CREATED,
      );
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /login â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body as { email: string; password: string };

      const result = await authService.login({ email, password });

      setTokenCookies(res, result.accessToken, result.refreshToken);

      successResponse(
        res,
        { user: result.user, accessToken: result.accessToken },
        SUCCESS_MESSAGES.LOGIN_SUCCESS,
      );
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /refresh-token â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Prefer the HTTP-only cookie; allow a JSON body fallback for API clients
      const token =
        (req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] as string | undefined) ??
        (req.body as { refreshToken?: string }).refreshToken;

      if (!token) {
        errorResponse(res, ERROR_MESSAGES.REFRESH_TOKEN_NOT_FOUND, HTTP_STATUS.UNAUTHORIZED);
        return;
      }

      const newPair = await authService.refreshToken(token);

      setTokenCookies(res, newPair.accessToken, newPair.refreshToken);

      successResponse(
        res,
        { accessToken: newPair.accessToken },
        SUCCESS_MESSAGES.TOKEN_REFRESHED,
      );
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, HTTP_STATUS.UNAUTHORIZED);
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /logout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token =
        (req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN] as string | undefined) ??
        (req.body as { refreshToken?: string }).refreshToken;

      if (token) {
        await authService.logout(token);
      }

      clearTokenCookies(res);

      successResponse(res, null, SUCCESS_MESSAGES.LOGOUT_SUCCESS);
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /logout-all â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async logoutAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;

      await authService.logoutAll(userId);

      clearTokenCookies(res);

      successResponse(res, null, 'Logged out from all devices successfully.');
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /forgot-password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body as { email: string };

      await authService.forgotPassword(email);

      // Always return 200 to prevent user enumeration
      successResponse(res, null, SUCCESS_MESSAGES.PASSWORD_RESET_EMAIL_SENT);
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /reset-password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, newPassword } = req.body as {
        token: string;
        newPassword: string;
      };

      await authService.resetPassword(token, newPassword);

      successResponse(res, null, SUCCESS_MESSAGES.PASSWORD_RESET_SUCCESS);
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ POST /change-password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;
      const { oldPassword, newPassword } = req.body as {
        oldPassword: string;
        newPassword: string;
      };

      await authService.changePassword(userId, oldPassword, newPassword);

      // Clear cookies so the client must re-authenticate with new credentials
      clearTokenCookies(res);

      successResponse(res, null, SUCCESS_MESSAGES.PASSWORD_CHANGED);
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }

  // â”€â”€ GET /profile â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = (req as AuthRequest).user;

      const user = await authService.getProfile(userId);

      successResponse(res, { user }, SUCCESS_MESSAGES.PROFILE_FETCHED);
    } catch (err) {
      if (err instanceof Error) {
        errorResponse(res, err.message, httpStatusForError(err));
        return;
      }
      next(err);
    }
  }
}

// Export a singleton instance for use throughout the application
export const authController = new AuthController();
