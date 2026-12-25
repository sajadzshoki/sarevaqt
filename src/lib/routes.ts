import type { Role } from "@/types/models";

/** Post-auth destination without changing the approved screen components. */
export function homeForRole(role: Role): string {
  if (role === "business") return "/business";
  if (role === "staff" || role === "admin") return "/profile";
  return "/";
}
