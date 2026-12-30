import { apiError } from "../http-error.js";

export function asQuery(query: Record<string, unknown>, allowed: readonly string[]): Record<string, unknown> {
  for (const key of Object.keys(query)) {
    if (!allowed.includes(key)) throw apiError(400, "http: 400", "Unknown field");
  }
  return query;
}

export function optionalQueryString(query: Record<string, unknown>, key: string, max = 80): string | undefined {
  const value = query[key];
  if (value == null || value === "") return undefined;
  if (typeof value !== "string") throw apiError(400, "http: 400", "Invalid query");
  if (value.length > max) throw apiError(400, "http: 400", "Invalid query");
  return value;
}

export function requiredQueryString(query: Record<string, unknown>, key: string, max = 80): string {
  const value = optionalQueryString(query, key, max);
  if (!value) throw apiError(400, "http: 400", `Missing ${key}`);
  return value;
}

export function optionalQueryBoolean(query: Record<string, unknown>, key: string): boolean | undefined {
  const value = query[key];
  if (value == null || value === "") return undefined;
  if (value === true || value === "true" || value === "1") return true;
  if (value === false || value === "false" || value === "0") return false;
  throw apiError(400, "http: 400", "Invalid query");
}

export function optionalQueryNumber(query: Record<string, unknown>, key: string): number | undefined {
  const value = query[key];
  if (value == null || value === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw apiError(400, "http: 400", "Invalid query");
  return parsed;
}

export function optionalQueryList(query: Record<string, unknown>, key: string): string[] | undefined {
  const value = query[key];
  if (value == null || value === "") return undefined;
  if (typeof value !== "string") throw apiError(400, "http: 400", "Invalid query");
  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length ? items : undefined;
}
