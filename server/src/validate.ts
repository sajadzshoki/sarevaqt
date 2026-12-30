import { apiError } from "./http-error.js";

export function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw apiError(400, "http: 400", "Invalid body");
  }
  return value as Record<string, unknown>;
}

export function rejectUnknown(body: Record<string, unknown>, allowed: readonly string[]): void {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw apiError(400, "http: 400", "Unknown field");
  }
}

export function requiredString(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) throw apiError(400, "http: 400", "Invalid body");
  return value;
}

export function optionalString(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw apiError(400, "http: 400", "Invalid body");
  return value;
}

export function requireBoundedString(value: unknown, maxLength: number, allowEmpty = true): string {
  if (typeof value !== "string") throw apiError(400, "http: 400", "Invalid body");
  if (!allowEmpty && !value.trim()) throw apiError(400, "http: 400", "Invalid body");
  if (value.length > maxLength) throw apiError(400, "http: 400", "Invalid body");
  return value;
}

export function requireBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") throw apiError(400, "http: 400", "Invalid body");
  return value;
}

export function requireNullableBoundedString(value: unknown, maxLength: number): string | null {
  if (value === null) return null;
  return requireBoundedString(value, maxLength);
}

export function requireNullableCoordinate(value: unknown, min: number, max: number): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw apiError(400, "http: 400", "Invalid body");
  }
  return value;
}
