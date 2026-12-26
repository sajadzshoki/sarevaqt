import { categoryImageUrl, categoryTones } from "./categoryArtwork";
import type { Category } from "@/types/models";

/** Normalize old API/mock records without changing their persisted identity. */
export function normalizeCategory(category: Category, index = 0): Category {
  return {
    ...category,
    imageUrl: category.imageUrl ?? categoryImageUrl(category.icon),
    active: category.active !== false,
    sortOrder: category.sortOrder ?? (category.id === "all" ? 0 : index + 1),
    showOnHome: category.showOnHome ?? true,
    tone: category.tone ?? categoryTones[category.icon],
  };
}

export function sortCategories(categories: readonly Category[]): Category[] {
  return categories.map((category, index) => normalizeCategory(category, index))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/** Home hides only non-all categories explicitly removed from Home. */
export function categoriesForHome(categories: readonly Category[]): Category[] {
  return sortCategories(categories).filter((category) => category.id === "all"
    || (category.active !== false && category.showOnHome !== false));
}

/** Search retains active categories even when their Home tile is disabled. */
export function categoriesForDiscovery(categories: readonly Category[]): Category[] {
  return sortCategories(categories).filter((category) => category.active !== false);
}
