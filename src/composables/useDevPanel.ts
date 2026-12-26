import usersJson from "@/mocks/users.json";
import type { TestUser } from "@/types/models";

const testUsers = (usersJson as TestUser[]).filter((user) => user.role !== "guest");

/** The reduced dev drawer exposes only role-aware test accounts. */
export function useDevPanel() {
  return { testUsers };
}
