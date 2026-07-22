import { PaginationParams, PaginatedResult } from '@app-types/index';
import {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} from '@constants/index';

// ---------------------------------------------------------------------------
// Extract pagination params from a query string object
// ---------------------------------------------------------------------------

/**
 * Parse and validate pagination query parameters from an Express `req.query`
 * (which arrives as `Record<string, string | string[] | ParsedQs | ...>`).
 * Callers can safely cast `req.query as Record<string, string>` before passing.
 *
 * Clamps `limit` to [1, MAX_LIMIT]. Clamps `page` to [1, âˆž).
 *
 * @param query Flat string map of query parameters
 * @returns Validated and normalised PaginationParams
 */
export function getPaginationParams(
  query: Record<string, string | undefined>,
): PaginationParams {
  const rawPage = parseInt(query['page'] ?? '', 10);
  const rawLimit = parseInt(query['limit'] ?? '', 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : DEFAULT_PAGE;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, MAX_LIMIT)
      : DEFAULT_LIMIT;

  const search =
    typeof query['search'] === 'string' && query['search'].trim().length > 0
      ? query['search'].trim()
      : undefined;

  const sortBy =
    typeof query['sortBy'] === 'string' && query['sortBy'].trim().length > 0
      ? query['sortBy'].trim()
      : undefined;

  const rawSortOrder = query['sortOrder'];
  const sortOrder: 'asc' | 'desc' | undefined =
    rawSortOrder === 'asc' || rawSortOrder === 'desc' ? rawSortOrder : undefined;

  const status =
    typeof query['status'] === 'string' && query['status'].trim().length > 0
      ? query['status'].trim()
      : undefined;

  return { page, limit, search, sortBy, sortOrder, status };
}

// ---------------------------------------------------------------------------
// Derive Prisma skip / take from pagination params
// ---------------------------------------------------------------------------

/**
 * Convert pagination params into a Prisma-compatible `{ skip, take }` object
 * for use in `findMany` queries.
 *
 * @param params Validated PaginationParams
 * @returns `{ skip: number; take: number }`
 */
export function getPrismaSkipTake(
  params: PaginationParams,
): { skip: number; take: number } {
  const skip = (params.page - 1) * params.limit;
  const take = params.limit;
  return { skip, take };
}

// ---------------------------------------------------------------------------
// Build a PaginatedResult from raw data + count
// ---------------------------------------------------------------------------

/**
 * Wrap a Prisma result set and total count into a fully-populated
 * PaginatedResult that can be handed directly to `paginatedResponse()`.
 *
 * @param data   Array of records returned by the database
 * @param total  Total number of records matching the query (from `count`)
 * @param params The same PaginationParams used to query the database
 * @returns      PaginatedResult<T>
 */
export function buildPaginatedResult<T>(
  data: T[],
  total: number,
  params: PaginationParams,
): PaginatedResult<T> {
  const totalPages = total === 0 ? 1 : Math.ceil(total / params.limit);
  const hasNext = params.page < totalPages;
  const hasPrev = params.page > 1;

  return {
    data,
    total,
    page: params.page,
    limit: params.limit,
    totalPages,
    hasNext,
    hasPrev,
  };
}
