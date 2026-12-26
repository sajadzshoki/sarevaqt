import type { Icon } from "@tabler/icons-react";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

interface CategoryTileProps {
  icon?: Icon;
  imageUrl?: string;
  label: string;
  onClick?: () => void;
  selected?: boolean;
  /** `health` is the one pink-red tile: image and a faint tint of the surface. */
  tone?: "violet" | "health";
}

/** Transparent category artwork over a label; icon support remains for management shortcuts. */
export function CategoryTile({ icon: TileIcon, imageUrl, label, tone = "violet", onClick, selected }: CategoryTileProps) {
  const health = tone === "health";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "pressable flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-md border border-border px-1 py-3 shadow-card",
        health ? "bg-gradient-card-health" : "bg-gradient-card",
        selected && "border-primary ring-2 ring-primary/20",
      )}
    >
      {imageUrl ? (
        <img src={mediaUrl(imageUrl)} alt="" width={40} height={40} className="size-10 shrink-0 object-contain" aria-hidden="true" />
      ) : TileIcon ? (
        <TileIcon className={cn("icon-xl", health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      ) : null}
      <span className="whitespace-nowrap text-small text-text">{label}</span>
    </button>
  );
}
