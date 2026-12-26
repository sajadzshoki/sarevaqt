import type { CategoryIcon, CategoryTone } from "@/types/models";

/** Project-owned transparent raster artwork; admin can replace any category image. */
export const categoryArtwork: Record<CategoryIcon, string> = {
  grid: "/media/categories/grid.png",
  barbell: "/media/categories/sport.png",
  scissors: "/media/categories/barber.png",
  heart: "/media/categories/health.png",
  car: "/media/categories/car.png",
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
