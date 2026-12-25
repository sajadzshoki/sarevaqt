import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface ListRowProps {
  leading: ReactNode;
  title: string;
  subtitle: ReactNode;
  trailing?: ReactNode;
  /** Flat rows are grouped inside a parent card; the default remains the approved standalone row. */
  flat?: boolean;
}

/** Leading media, title + subtitle, trailing slot. Radius lg with 8px padding nests a radius-sm thumb. */
export function ListRow({ leading, title, subtitle, trailing, flat = false }: ListRowProps) {
  return (
    <div className={cn(
      "flex items-center gap-2 p-2",
      !flat && "rounded-lg border border-border bg-gradient-card shadow-card",
    )}>
      {leading}
      <div className="min-w-0 flex-1 ps-1">
        <p className="truncate text-body font-bold text-text">{title}</p>
        <p className="flex items-center gap-1 truncate text-small text-text-muted">{subtitle}</p>
      </div>
      {trailing}
    </div>
  );
}
