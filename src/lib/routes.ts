import type { Role } from "@/types/models";

/** Post-auth destination without changing the approved screen components. */
export function homeForRole(role: Role): string {
  if (role === "business") return "/business";
  if (role === "staff") return "/profile";
  if (role === "admin") return "/admin";
  return "/";
}

/** Only same-origin application paths are accepted as post-auth return targets. */
export function safeReturnTo(value: string | null, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/auth/") || value.includes("\\") || /[\r\n]/.test(value)) {
    return fallback;
  }
  return value;
}

export function loginPath(returnTo?: string | null): string {
  const target = returnTo ? `?${new URLSearchParams({ returnTo }).toString()}` : "";
  return `/auth/login${target}`;
}
