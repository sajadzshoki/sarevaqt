/** Invalidate cached home payloads after a business-mode write. */
let revision = 0;

export function homeCacheRevision(): number {
  return revision;
}

export function invalidateHomeCache(): void {
  revision += 1;
}
