/** Shared API transport: base URL, credentials, optional Bearer token, stable error codes. */

const TOKEN_KEY = "sarevaqt.apiAccessToken";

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

export function getApiAccessToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setApiAccessToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Private mode or non-browser test environments may block storage.
  }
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

export interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  /** When true, HTTP 404 resolves to `null` instead of throwing. */
  nullOn404?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { ...options.headers };
  if (options.body !== undefined && headers["content-type"] == null && headers["Content-Type"] == null) {
    headers["content-type"] = "application/json";
  }
  const token = getApiAccessToken();
  if (token && headers.authorization == null && headers.Authorization == null) {
    headers.authorization = `Bearer ${token}`;
  }
  const csrf = readCookie("csrf");
  if (csrf && headers["x-csrf-token"] == null) headers["x-csrf-token"] = csrf;

  const response = await fetch(apiUrl(path), {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (options.nullOn404 && response.status === 404) return null as T;

  const payload = await readBody(response);
  if (!response.ok) throw new ApiError(errorCode(payload, response.status), response.status);
  return payload as T;
}
