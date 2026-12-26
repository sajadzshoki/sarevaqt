import homeJson from "./home.json";
import locationsJson from "./locations.json";
import neighborhoodsJson from "./neighborhoods.json";
import provincesJson from "./provinces.json";
import { listMockAccounts } from "./authAccounts";
import { readJson, writeJson } from "./store";
import { categoryImageUrl } from "@/lib/categoryArtwork";
import type { AdminUser, Category, City, HomeData, Neighborhood, Province } from "@/types/models";

export interface AdminLocationStore {
  provinces: Province[];
  cities: City[];
  neighborhoods: Neighborhood[];
}

const base = homeJson as HomeData;
const seedProvinces = provincesJson as Province[];

function fallbackLocations(): AdminLocationStore {
  return {
    provinces: seedProvinces.map((province) => ({ ...province, active: true })),
    cities: (locationsJson as City[]).map((city, index) => ({
      ...city,
      provinceId: seedProvinces[index]?.id,
      active: true,
    })),
    neighborhoods: (neighborhoodsJson as Neighborhood[]).map((neighborhood) => ({
      ...neighborhood,
      active: true,
    })),
  };
}

export function readAdminLocations(): AdminLocationStore {
  const stored = readJson<Partial<AdminLocationStore> | null>("adminLocations", null);
  if (!stored) return fallbackLocations();
  const fallback = fallbackLocations();
  return {
    provinces: stored.provinces ?? fallback.provinces,
    cities: stored.cities ?? fallback.cities,
    neighborhoods: stored.neighborhoods ?? fallback.neighborhoods,
  };
}

export function writeAdminLocations(locations: AdminLocationStore): void {
  writeJson("adminLocations", locations);
}

export function readAdminCategories(): Category[] {
  const stored = readJson<Category[] | null>("adminCategories", null);
  if (stored) return stored;
  return (base.categories as Category[])
    .filter((category) => category.id !== "all")
    .map((category) => ({ ...category, imageUrl: category.imageUrl ?? categoryImageUrl(category.icon), active: true }));
}

export function writeAdminCategories(categories: Category[]): void {
  writeJson("adminCategories", categories);
}

export function readAdminUsers(): AdminUser[] {
  return listMockAccounts().map((account) => ({
    id: account.id,
    name: account.name,
    phone: account.phone,
    role: account.role,
    cityId: account.cityId,
    businessId: account.businessId ?? null,
    active: account.active !== false,
    createdAt: account.createdAt,
  }));
}
