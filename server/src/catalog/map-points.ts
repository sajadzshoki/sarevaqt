import type { PrismaService } from "../prisma.service.js";
import { approximateBusinessPosition } from "./privacy.js";

/** Recompute stored public map points after location coordinates change. */
export async function refreshBusinessMapPoints(
  prisma: PrismaService,
  cityIds?: string[],
): Promise<void> {
  const rows = await prisma.business.findMany({
    where: cityIds?.length ? { cityId: { in: cityIds } } : undefined,
    select: {
      id: true,
      cityId: true,
      neighborhoodId: true,
      city: { select: { lat: true, lng: true } },
      neighborhood: { select: { lat: true, lng: true } },
    },
  });
  for (const row of rows) {
    const point = approximateBusinessPosition({
      cityId: row.cityId,
      neighborhoodId: row.neighborhoodId,
      cityLat: row.city.lat,
      cityLng: row.city.lng,
      neighborhoodLat: row.neighborhood?.lat ?? null,
      neighborhoodLng: row.neighborhood?.lng ?? null,
    });
    await prisma.business.update({
      where: { id: row.id },
      data: { mapLat: point?.mapLat ?? null, mapLng: point?.mapLng ?? null },
    });
  }
}
