import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { cn } from "@/utils/cn";

interface PaginationProps {
  /** One-based current page. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

function pageWindow(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const pages = new Set([1, pageCount, page - 1, page, page + 1].filter((value) => value >= 1 && value <= pageCount));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1]! > 1) result.push("ellipsis");
    result.push(value);
  });
  return result;
}

const buttonClass = cn(
  "pressable grid min-h-11 min-w-11 place-items-center rounded-full border border-border bg-gradient-card px-2 text-body font-bold text-text shadow-card",
  "disabled:cursor-not-allowed disabled:opacity-45",
);

/** Shared page navigation (RTL: previous is a right chevron, next a left one). */
export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  const current = Math.min(Math.max(page, 1), pageCount);
  return (
    <nav aria-label={t("common.pageLabel", { page: formatNumber(current) })} className="flex items-center justify-center gap-1.5">
      <button
        type="button"
        aria-label={t("common.previousPage")}
        disabled={current <= 1}
        onClick={() => onChange(current - 1)}
        className={buttonClass}
      >
        <IconChevronRight className="icon-md" aria-hidden="true" />
      </button>
      {pageWindow(current, pageCount).map((item, index) => item === "ellipsis" ? (
        <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-text-muted">…</span>
      ) : (
        <button
          key={item}
          type="button"
          aria-label={t("common.pageLabel", { page: formatNumber(item) })}
          aria-current={item === current ? "page" : undefined}
          onClick={() => onChange(item)}
          className={cn(buttonClass, item === current && "border-primary bg-primary text-on-primary shadow-none")}
        >
          {formatNumber(item)}
        </button>
      ))}
      <button
        type="button"
        aria-label={t("common.nextPage")}
        disabled={current >= pageCount}
        onClick={() => onChange(current + 1)}
        className={buttonClass}
      >
        <IconChevronLeft className="icon-md" aria-hidden="true" />
      </button>
    </nav>
  );
}
