/** Shared API transport: base URL, credentials, Android Bearer token, CSRF, stable error codes. */

import { getApiAccessToken, isAndroidApp } from "./secure-token";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number) {
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function apiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";
  return configured;
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/api")
    ? path
    : `/api${path.startsWith("/") ? path : `/${path}`}`;
  return `${apiBaseUrl()}${normalized}`;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const [key, ...rest] = part.split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

async function readBody(response: Response): Promise<unknown> {
  if (typeof response.text === "function") {
    const text = await response.text();
    if (!text) return undefined;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  if (typeof response.json === "function") return response.json();
  return undefined;
}

function errorCode(body: unknown, status: number): string {
  if (body && typeof body === "object" && "error" in body) {
    const error = (body as { error?: { code?: unknown } }).error;
    if (error && typeof error.code === "string" && error.code) return error.code;
  }
  return `http: ${status}`;
}

async function ensureCsrfCookie(): Promise<void> {
  if (typeof document === "undefined" || readCookie("csrf") || isAndroidApp()) return;
  await fetch(apiUrl("/health"), { credentials: "include" });
}

export interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** When true, HTTP 404 resolves to `null` instead of throwing. */
  nullOn404?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") await ensureCsrfCookie();

  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined && headers["content-type"] == null && headers["Content-Type"] == null) {
    headers["content-type"] = "application/json";
  }
  const token = await getApiAccessToken();
  if (token && headers.authorization == null && headers.Authorization == null) {
    headers.authorization = `Bearer ${token}`;
  }
  if (isAndroidApp()) headers["x-client-platform"] = "android";
  const csrf = readCookie("csrf");
  if (csrf && headers["x-csrf-token"] == null) headers["x-csrf-token"] = csrf;

  const response = await fetch(apiUrl(path), {
    method,
    credentials: "include",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (options.nullOn404 && response.status === 404) return null as T;

  const payload = await readBody(response);
  if (!response.ok) throw new ApiError(errorCode(payload, response.status), response.status);
  return payload as T;
}
