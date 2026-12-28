import homeJson from "./home.json";
import { readJson, writeJson } from "./store";
import type { HomeBanner } from "@/services/types";

const seed = (homeJson as { promotion: { discountPercent: number; subtitle: string; imageUrl: string } }).promotion;

/** The editable Home promo banner; seeded from the static home promotion. */
export function readHomeBanner(): HomeBanner {
  return readJson<HomeBanner>("homeBanner", {
    discountPercent: seed.discountPercent,
    subtitle: seed.subtitle,
    imageUrl: seed.imageUrl,
    active: true,
  });
}

export function writeHomeBanner(banner: HomeBanner): HomeBanner {
  writeJson("homeBanner", banner);
  return banner;
}
