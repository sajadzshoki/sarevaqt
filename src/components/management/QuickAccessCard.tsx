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
 * Theme-aware glass dashboard shortcut: layered corner glows in the tone
 * accent, a circular glass icon well with a soft coloured glow, and a
 * small circular navigation arrow on the opposite side. The accent comes
 * from quick-accent-* token utilities; face and foregrounds follow the
 * theme via --quick-* token vars (pale glass in light, deep glass in dark).
 */
export function QuickAccessCard({ icon: Glyph, label, hint, tone, onClick }: QuickAccessCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "pressable quick-card group relative min-h-20 w-full overflow-hidden rounded-lg p-3 text-start transition-motion hover:-translate-y-1",
        accents[tone],
      )}
    >
      <span aria-hidden="true" className="quick-glow pointer-events-none absolute -top-10 -start-8 size-28 rounded-full" />
      <span aria-hidden="true" className="quick-glow pointer-events-none absolute -bottom-12 -end-6 size-24 rounded-full opacity-60" />
      <span className="relative flex items-center gap-3">
        <span className="quick-icon-well grid size-10 shrink-0 place-items-center rounded-full">
          <Glyph className="icon-md quick-fg" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-section font-bold leading-6 quick-fg">{label}</span>
          {hint ? <span className="block truncate text-small leading-5 quick-fg-muted">{hint}</span> : null}
        </span>
        <span className="quick-arrow grid size-8 shrink-0 place-items-center rounded-full">
          <IconChevronLeft className="icon-sm quick-fg transition-motion group-hover:-translate-x-0.5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
