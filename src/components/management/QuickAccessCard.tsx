import { IconChevronLeft, type Icon } from "@tabler/icons-react";
import { cn } from "@/utils/cn";

export type QuickAccessTone = "violet" | "blue" | "rose" | "amber";

const backgrounds: Record<QuickAccessTone, string> = {
  violet: "from-primary to-primary-strong",
  blue: "from-info to-primary",
  rose: "from-danger to-primary",
  amber: "from-accent to-danger",
};

interface QuickAccessCardProps {
  icon: Icon;
  label: string;
  tone: QuickAccessTone;
  onClick: () => void;
}

/** A dimensional shortcut with its own colour, raised icon well and pressed depth. */
export function QuickAccessCard({ icon: Glyph, label, tone, onClick }: QuickAccessCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "pressable button-3d group relative min-h-28 w-full overflow-hidden rounded-2xl border border-on-primary/30 bg-gradient-to-br p-3 text-start text-on-primary shadow-raised transition-motion hover:-translate-y-1",
        backgrounds[tone],
      )}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -end-5 -top-7 size-20 rounded-full bg-on-primary/10" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-8 -start-4 size-16 rounded-full bg-accent-bright/20" />
      <span className="relative flex items-start justify-between gap-2">
        <span className="grid size-11 place-items-center rounded-xl border border-on-primary/20 bg-on-primary/20 shadow-card">
          <Glyph className="icon-xl" aria-hidden="true" />
        </span>
        <IconChevronLeft className="icon-md mt-1 text-on-primary/70 transition-motion group-hover:-translate-x-1" aria-hidden="true" />
      </span>
      <span className="relative mt-3 block text-body font-bold leading-6">{label}</span>
      <span aria-hidden="true" className="relative mt-2 block h-1 w-8 rounded-full bg-on-primary/50" />
    </button>
  );
}
