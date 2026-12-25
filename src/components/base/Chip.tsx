import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  trailing?: ReactNode;
  tone?: "default" | "success";
}

export function Chip({ icon, trailing, tone = "default", className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      className={cn(
        "pressable inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full disabled:cursor-not-allowed disabled:opacity-60",
        "border border-border bg-gradient-card px-2.5 text-small shadow-card xs:px-3",
        tone === "success" ? "font-bold text-success" : "text-text",
        className,
      )}
      {...rest}
    >
      {icon}
      <span>{children}</span>
      {trailing}
    </button>
  );
}
