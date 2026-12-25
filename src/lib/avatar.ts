/** Stable, deterministic presentation for people without an uploaded avatar. */
const AVATAR_GRADIENTS = [
  ["#6a3bd9", "#f08a5d"],
  ["#2563eb", "#06b6d4"],
  ["#7c3aed", "#ec4899"],
  ["#0f766e", "#84cc16"],
  ["#c2410c", "#f59e0b"],
  ["#4338ca", "#8b5cf6"],
  ["#be185d", "#f43f5e"],
  ["#0369a1", "#6366f1"],
] as const;

/** Hash Unicode user identities without relying on randomness or browser state. */
function identityHash(identity: string): number {
  let hash = 2166136261;
  for (const character of identity) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** The same user ID always gets the same gradient, across renders and sessions. */
export function avatarGradientFor(identity: string): string {
  const hash = identityHash(identity || "guest");
  const [from, to] = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length]!;
  const angle = 115 + (hash % 71);
  return `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)`;
}

/** Use the first name character, or the first phone digit when no name exists. */
export function avatarInitial(name?: string | null, phone?: string | null): string {
  const displayName = name?.trim();
  if (displayName) return Array.from(displayName)[0] ?? "؟";
  const phoneDigits = Array.from(phone?.trim() ?? "").find((character) => /[0-9۰-۹٠-٩]/.test(character));
  return phoneDigits ?? "؟";
}
