import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PrismaService } from "../prisma.service.js";

interface MockProvince { id: string; name: string }
interface MockCity { id: string; name: string }
interface MockNeighborhood { id: string; name: string; cityId: string }
interface MockCategory {
  id: string;
  name: string;
  icon: string;
  imageUrl?: string;
  sortOrder?: number;
  showOnHome?: boolean;
  tone?: string;
}

function mocksDir(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../src/mocks");
}

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(mocksDir(), name), "utf8")) as T;
}

function provinceForCity(cityId: string): string {
  if (cityId === "shiraz") return "province-shiraz";
  if (cityId === "isfahan") return "province-isfahan";
  return "province-tehran";
}

/**
 * Idempotent production reference data. Until the owner provides files, this
 * keeps the current mock provinces, cities, neighborhoods and categories.
 * Demo businesses stay behind SEED_DEV_USERS.
 */
export async function seedReferenceData(prisma: PrismaService): Promise<void> {
  const provinces = readJson<MockProvince[]>("provinces.json");
  const cities = readJson<MockCity[]>("locations.json");
  const neighborhoods = readJson<MockNeighborhood[]>("neighborhoods.json");
  const home = readJson<{ categories: MockCategory[] }>("home.json");

  for (const province of provinces) {
    await prisma.province.upsert({
      where: { id: province.id },
      update: { name: province.name, active: true },
      create: { id: province.id, name: province.name, active: true },
    });
  }

  for (const city of cities) {
    await prisma.city.upsert({
      where: { id: city.id },
      update: { name: city.name, provinceId: provinceForCity(city.id), active: true },
      create: { id: city.id, name: city.name, provinceId: provinceForCity(city.id), active: true },
    });
  }

  for (const neighborhood of neighborhoods) {
    await prisma.neighborhood.upsert({
      where: { id: neighborhood.id },
      update: { name: neighborhood.name, cityId: neighborhood.cityId, active: true },
      create: {
        id: neighborhood.id,
        name: neighborhood.name,
        cityId: neighborhood.cityId,
        active: true,
      },
    });
  }

  for (const category of home.categories.filter((item) => item.id !== "all")) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {
        name: category.name,
        icon: category.icon,
        imageUrl: category.imageUrl ?? null,
        tone: category.tone ?? null,
        active: true,
        sortOrder: category.sortOrder ?? 0,
        showOnHome: category.showOnHome !== false,
      },
      create: {
        id: category.id,
        name: category.name,
        icon: category.icon,
        imageUrl: category.imageUrl ?? null,
        tone: category.tone ?? null,
        active: true,
        sortOrder: category.sortOrder ?? 0,
        showOnHome: category.showOnHome !== false,
      },
    });
  }
}
