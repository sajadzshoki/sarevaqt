import type { CategoryIcon, CategoryTone } from "@/types/models";

/** Project-owned transparent raster artwork; admin can replace any category image. */
export const categoryArtwork: Record<CategoryIcon, string> = {
  grid: "/media/categories/grid.png",
  barbell: "/media/categories/sport.png",
  scissors: "/media/categories/barber.png",
  heart: "/media/categories/health.png",
  car: "/media/categories/car.png",
};

/**
 * One unique transparent photo per seeded category id (never reused across
 * categories). Records carrying their own `imageUrl` (seed data, admin
 * uploads) always win over these defaults.
 */
export const categoryArtworkById: Partial<Record<string, string>> = {
  all: "/media/categories/grid.png",
  sport: "/media/categories/sport.png",
  barber: "/media/categories/barber.png",
  health: "/media/categories/health.png",
  car: "/media/categories/car.png",
  beauty: "/media/categories/beauty.png",
  massage: "/media/categories/massage.png",
  fitness: "/media/categories/fitness.png",
  "auto-care": "/media/categories/auto-care.png",
  "home-services": "/media/categories/home-services.png",
};

export const categoryTones: Record<CategoryIcon, CategoryTone> = {
  grid: "violet",
  barbell: "amber",
  scissors: "rose",
  heart: "health",
  car: "blue",
};

export function categoryImageUrl(icon: CategoryIcon): string {
  return categoryArtwork[icon];
}

/** Default image for a category: its own photo when seeded, else the icon artwork. */
export function categoryDefaultImageUrl(categoryId: string, icon: CategoryIcon): string {
  return categoryArtworkById[categoryId] ?? categoryArtwork[icon];
}
