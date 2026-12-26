/**
 * API-family builds leave media paths to the backend/CDN. Mock builds use
 * media.ts to resolve the project's bundled fixtures instead.
 */
export function mediaUrl(path: string): string {
  return path;
}
