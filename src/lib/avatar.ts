/**
 * Stable, deterministic presentation for people without an uploaded avatar.
 * Gradients are built only from design-system colour tokens (violet /
 * orange / pink family) so both themes resolve through the token layer.
 */
const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, var(--color-icon-from), var(--color-primary-strong))",
  "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
  "linear-gradient(160deg, var(--color-accent-bright), var(--color-primary))",
  "linear-gradient(135deg, var(--color-icon-health-from), var(--color-primary))",
  "linear-gradient(160deg, var(--color-primary-strong), var(--color-icon-health-from))",
  "linear-gradient(135deg, var(--color-icon-from), var(--color-accent))",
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

/** The same user always gets the same token gradient. */
export function avatarGradientFor(identity: string): string {
  return AVATAR_GRADIENTS[identityHash(identity || "guest") % AVATAR_GRADIENTS.length]!;
}

/** First character of the name, or "" when there is no name (icon fallback). */
export function avatarInitial(name?: string | null): string {
  const displayName = name?.trim();
  return displayName ? Array.from(displayName)[0] ?? "" : "";
}
