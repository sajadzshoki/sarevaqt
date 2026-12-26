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
  /** Home's uniform, colour-free category grid. */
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
  const health = tone === "health";
  const treatment = neutral ? "border-border bg-surface-top" : imageUrl || !health ? imageTones[tone] : "bg-gradient-card-health";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "pressable flex w-full flex-col items-center justify-center rounded-md border border-border",
        !neutral && "shadow-card",
        compact ? "min-h-16 gap-1 px-1 py-2" : "min-h-20 gap-1.5 px-1 py-3",
        treatment,
        selected && "border-primary ring-2 ring-primary/20",
      )}
    >
      {imageUrl ? (
        <img src={mediaUrl(imageUrl)} alt="" width={40} height={40} className={cn("shrink-0 object-contain", compact ? "size-8" : "size-10", neutral && "grayscale")} aria-hidden="true" />
      ) : TileIcon ? (
        <TileIcon className={cn(compact ? "icon-lg" : "icon-xl", neutral ? "text-text-muted" : health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      ) : null}
      <span className="max-w-full whitespace-normal text-center text-small leading-4 text-text">{label}</span>
    </button>
  );
}
