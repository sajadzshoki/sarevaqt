import { apiError } from "../http-error.js";

export const DEFAULT_PAGE_SIZE = 15;
export const MAX_PAGE_SIZE = 50;

export interface PageQuery {
  offset: number;
  limit: number;
}

export interface PageMeta {
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
}

export function parsePageQuery(query: Record<string, unknown>, paginateByDefault: boolean): PageQuery | null {
  const hasOffset = query.offset != null && query.offset !== "";
  const hasLimit = query.limit != null && query.limit !== "";
  if (!paginateByDefault && !hasOffset && !hasLimit) return null;
  const offset = hasOffset ? parseNonNegativeInt(query.offset, "offset") : 0;
  const rawLimit = hasLimit ? parsePositiveInt(query.limit, "limit") : DEFAULT_PAGE_SIZE;
  const limit = Math.min(rawLimit, MAX_PAGE_SIZE);
  return { offset, limit };
}

export function pageMeta(total: number, page: PageQuery, returned: number): PageMeta {
  return {
    total,
    offset: page.offset,
    limit: page.limit,
    hasMore: page.offset + returned < total,
  };
}

function parseNonNegativeInt(value: unknown, key: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) throw apiError(400, "http: 400", `Invalid ${key}`);
  return parsed;
}

function parsePositiveInt(value: unknown, key: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) throw apiError(400, "http: 400", `Invalid ${key}`);
  return parsed;
}
