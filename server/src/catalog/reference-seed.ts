import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PrismaService } from "../prisma.service.js";

interface ReferenceProvince { id: string; name: string }
interface ReferenceCity {
  id: string;
  name: string;
  provinceId: string;
  lat?: number;
  lng?: number;
}
interface ReferenceNeighborhood {
  id: string;
  name: string;
  cityId: string;
  lat?: number;
  lng?: number;
}
interface ReferenceCategory {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
  sortOrder?: number;
  showOnHome?: boolean;
  tone?: string;
}

function referenceDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../reference");
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(referenceDir(), name), "utf8")) as T;
}

/**
 * Idempotent production reference data. Creates missing rows only; existing
 * imported or admin-edited names and flags are left unchanged. Demo businesses
 * stay behind SEED_DEV_USERS. Files live in server/reference.
 */
export async function seedReferenceData(prisma: PrismaService): Promise<void> {
  const provinces = readJson<ReferenceProvince[]>("provinces.json");
  const cities = readJson<ReferenceCity[]>("cities.json");
  const neighborhoods = readJson<ReferenceNeighborhood[]>("neighborhoods.json");
  const categories = readJson<ReferenceCategory[]>("categories.json");

  await prisma.province.createMany({
    data: provinces.map((province) => ({ id: province.id, name: province.name, active: true })),
    skipDuplicates: true,
  });
  await prisma.city.createMany({
    data: cities.map((city) => ({
      id: city.id,
      name: city.name,
      provinceId: city.provinceId,
      lat: city.lat ?? null,
      lng: city.lng ?? null,
      active: true,
    })),
    skipDuplicates: true,
  });
  await prisma.neighborhood.createMany({
    data: neighborhoods.map((neighborhood) => ({
      id: neighborhood.id,
      name: neighborhood.name,
      cityId: neighborhood.cityId,
      lat: neighborhood.lat ?? null,
      lng: neighborhood.lng ?? null,
      active: true,
    })),
    skipDuplicates: true,
  });
  await prisma.category.createMany({
    data: categories.map((category) => ({
      id: category.id,
      name: category.name,
      icon: category.icon,
      imageUrl: category.imageUrl ?? null,
      tone: category.tone ?? null,
      active: true,
      sortOrder: category.sortOrder ?? 0,
      showOnHome: category.showOnHome !== false,
    })),
    skipDuplicates: true,
  });
}
