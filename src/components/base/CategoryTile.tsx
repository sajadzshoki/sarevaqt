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
export function CategoryTile({ icon: TileIcon, imageUrl, label, tone = "violet", onClick, selected }: CategoryTileProps) {
  const health = tone === "health";
  const treatment = imageUrl ? imageTones[tone] : health ? "bg-gradient-card-health" : "bg-gradient-card";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "pressable flex min-h-20 w-full flex-col items-center justify-center gap-1.5 rounded-md border border-border px-1 py-3 shadow-card",
        treatment,
        selected && "border-primary ring-2 ring-primary/20",
      )}
    >
      {imageUrl ? (
        <img src={mediaUrl(imageUrl)} alt="" width={40} height={40} className="size-10 shrink-0 object-contain" aria-hidden="true" />
      ) : TileIcon ? (
        <TileIcon className={cn("icon-xl", health ? "icon-gradient-health" : "icon-gradient")} aria-hidden="true" />
      ) : null}
      <span className="max-w-full whitespace-normal text-center text-small leading-4 text-text">{label}</span>
    </button>
  );
}
