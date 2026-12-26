export interface DistancePoint {
  lat?: number | null;
  lng?: number | null;
  distanceKm: number;
}

function radians(value: number): number {
  return (value * Math.PI) / 180;
}

/** Haversine distance in kilometres for browser-geolocation sorting. */
export function haversineKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): number {
  const earthRadiusKm = 6371;
  const dLat = radians(toLat - fromLat);
  const dLng = radians(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function sortByDistance<T extends DistancePoint>(
  items: readonly T[],
  origin: { lat: number; lng: number } | null,
): T[] {
  if (!origin) return [...items];
  return items
    .map((item) => {
      const hasCoordinates =
        typeof item.lat === "number" &&
        Number.isFinite(item.lat) &&
        typeof item.lng === "number" &&
        Number.isFinite(item.lng);
      return {
        item,
        distance: hasCoordinates
          ? haversineKm(origin.lat, origin.lng, item.lat as number, item.lng as number)
          : null,
      };
    })
    .sort((a, b) => {
      if (a.distance === null) return b.distance === null ? 0 : 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    })
    .map(({ item, distance }) => (distance === null ? { ...item } : { ...item, distanceKm: distance }));
}
