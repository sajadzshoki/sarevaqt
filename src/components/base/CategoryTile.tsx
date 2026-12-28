import type { Icon } from "@tabler/icons-react";
import type { CategoryTone } from "@/types/models";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

interface CategoryTileProps {
  icon?: Icon;
  imageUrl?: string;
  label: string;
  onClick?: () => void;
  selected?: boolean;
  tone?: CategoryTone;
  /**
   * Home's uniform category grid: one soft neutral rounded-square tile holding
   * the photo, with the label below the tile (always two lines tall so rows
   * stay equal). Colour-free chrome in both themes.
   */
  neutral?: boolean;
  /** Slightly smaller tiles used only by that grid. */
  compact?: boolean;
}

const imageTones: Record<CategoryTone, string> = {
  violet: "border-border bg-surface-2",
  health: "border-danger/20 bg-danger-bg",
  amber: "border-accent/20 bg-accent/10",
  teal: "border-success/20 bg-success-bg",
  blue: "border-info/20 bg-info-bg",
  rose: "border-primary/20 bg-primary/10",
};

/** Transparent artwork with distinct image tiles; icon-only shortcuts keep the approved gradients. */
export function CategoryTile({ icon: TileIcon, imageUrl, label, tone = "violet", onClick, selected, neutral = false, compact = false }: CategoryTileProps) {
  if (neutral) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className="pressable flex w-full flex-col items-center gap-1.5"
      >
        <span
          className={cn(
            "flex aspect-square w-full items-center justify-center overflow-hidden rounded-md border border-border bg-surface-top shadow-card",
            selected && "border-primary ring-2 ring-primary/20",
          )}
        >
          {imageUrl ? (
            <img src={mediaUrl(imageUrl)} alt="" width={512} height={512} className="size-full object-contain" aria-hidden="true" />
          ) : TileIcon ? (
            <TileIcon className="icon-xl text-text-muted" aria-hidden="true" />
          ) : null}
        </span>
        <span className="line-clamp-2 min-h-8 max-w-full text-center text-small leading-4 text-text">{label}</span>
      </button>
    );
  }

  const health = tone === "health";
  const treatment = imageUrl || !health ? imageTones[tone] : "bg-gradient-card-health";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "pressable flex w-full flex-col items-center justify-center rounded-md border border-border",
        "shadow-card",
        compact ? "min-h-16 gap-1 px-1 py-2" : "min-h-20 gap-1.5 px-1 py-3",
        treatment,
        selected && "border-primary ring-2 ring-primary/20",
      )}
    >
      {imageUrl ? (
        <img src={mediaUrl(imageUrl)} alt="" width={40} height={40} className={cn("shrink-0 object-contain", compact ? "size-8" : "size-10")} aria-hidden="true" />
      ) : TileIcon ? (
        <TileIcon className={cn(compact ? "icon-lg" : "icon-xl", health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      ) : null}
      <span className="max-w-full whitespace-normal text-center text-small leading-4 text-text">{label}</span>
    </button>
  );
}
