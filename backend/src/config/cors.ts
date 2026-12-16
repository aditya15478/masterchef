import { config } from './env';

/**
 * Returns true when `origin` is allowed by ALLOWED_ORIGINS.
 * Entries are exact origins (https://app.example.com) or wildcard hosts
 * such as https://*.vercel.app (handy for Vercel preview deployments).
 */
export function isOriginAllowed(origin: string): boolean {
  return config.ALLOWED_ORIGINS.some((allowed) => {
    if (allowed === origin) return true;
    if (!allowed.includes('*')) return false;
    const pattern = allowed
      .split('*')
      .map((part) => part.replace(/[.+?^$(){}|[\]\\]/g, '\\$&'))
      .join('[^.]+');
    return new RegExp(`^${pattern}$`).test(origin);
  });
}
