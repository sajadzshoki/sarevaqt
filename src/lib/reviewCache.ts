let revision = 0;

export function reviewCacheRevision(): number {
  return revision;
}

export function invalidateReviewCache(): void {
  revision += 1;
}
