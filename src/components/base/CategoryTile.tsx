import type { Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

interface CategoryTileProps {
  icon: Icon;
  label: string;
  /** `health` is the one pink-red tile: icon and a faint tint of the surface. */
  tone?: "violet" | "health";
}

/** Gradient icon over a label. Used for Home categories and management quick access. */
export function CategoryTile({ icon: TileIcon, label, tone = "violet" }: CategoryTileProps) {
  const health = tone === "health";

  return (
    <button
      type="button"
      className={cn(
        "pressable flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-md border border-border px-1 py-3 shadow-card",
        health ? "bg-gradient-card-health" : "bg-gradient-card",
      )}
    >
      <TileIcon className={cn("icon-xl", health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      <span className="whitespace-nowrap text-small text-text">{label}</span>
    </button>
  );
}
