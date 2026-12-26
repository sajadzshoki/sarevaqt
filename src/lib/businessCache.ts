let revision = 0;

export function businessCacheRevision(): number {
  return revision;
}

export function invalidateBusinessCache(): void {
  revision += 1;
}
