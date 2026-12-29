import { IconChevronLeft, type Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

export type QuickAccessTone = "violet" | "blue" | "pink" | "orange";

const accents: Record<QuickAccessTone, string> = {
  violet: "quick-accent-violet",
  blue: "quick-accent-blue",
  pink: "quick-accent-pink",
  orange: "quick-accent-orange",
};

interface QuickAccessCardProps {
  icon: Icon;
  label: string;
  /** Optional short descriptive subtitle under the title. */
  hint?: string;
  tone: QuickAccessTone;
  onClick: () => void;
}

/**
 * Theme-aware glass dashboard shortcut: a translucent 3D face, a quiet
 * circular icon well, and a bare chevron aligned with the hint on the
 * physical left so the title and hint keep the full text width. The accent comes from
 * quick-accent-* token utilities; face and foregrounds follow the theme
 * via --quick-* token vars (pale glass in light, deep glass in dark).
 */
export function QuickAccessCard({ icon: Glyph, label, hint, tone, onClick }: QuickAccessCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "pressable quick-card group relative flex h-full min-h-24 w-full overflow-hidden rounded-lg p-3 text-start transition-motion hover:-translate-y-1",
        accents[tone],
      )}
    >
      <span className="flex h-full w-full flex-col gap-2">
        <span className="flex items-center gap-3">
          <span className="quick-icon-well grid size-10 shrink-0 place-items-center rounded-full">
            <Glyph className="icon-md quick-icon" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-section font-bold leading-6 quick-fg">{label}</span>
        </span>
        <span className="mt-auto flex items-center gap-2">
          {hint ? <span className="min-w-0 flex-1 text-small leading-5 quick-fg-muted">{hint}</span> : <span className="flex-1" />}
          <IconChevronLeft className="icon-sm shrink-0 quick-fg-muted transition-motion group-hover:-translate-x-0.5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
