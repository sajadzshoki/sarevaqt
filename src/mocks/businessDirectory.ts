import baseJson from "./business.json";
import showcaseJson from "./business-showcase.json";
import extraJson from "./business-extra.json";
import type { BusinessDetail } from "@/types/models";

const details = [baseJson, showcaseJson, ...extraJson] as BusinessDetail[];

export function findBusinessDetail(id: string): BusinessDetail | null {
  return details.find((item) => item.id === id) ?? null;
}
