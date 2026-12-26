import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

type Variant = "cta" | "primary" | "soft" | "accent" | "promo" | "danger";
type Size = "sm" | "md" | "lg";

// Weight belongs to the variant: `soft` is quiet, everything else is bold.
const variantClass: Record<Variant, string> = {
  cta: "bg-gradient-cta font-bold text-on-primary",
  primary: "bg-gradient-button-primary font-bold text-on-primary",
  soft: "border border-border bg-gradient-button-soft text-on-soft",
  accent: "bg-gradient-button-accent font-bold text-on-primary",
  promo: "bg-gradient-button-promo font-bold text-on-promo-action",
  danger: "bg-danger font-bold text-on-primary",
};

// `sm` is visually 36px; the ::after extends the touch target to 44px.
const sizeClass: Record<Size, string> = {
  sm: "min-h-9 gap-1.5 px-4 text-small after:absolute after:inset-x-0 after:-inset-y-1",
  md: "min-h-11 gap-2 px-5 text-body",
  lg: "min-h-14 gap-3 px-5 text-section",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Full width; label and icons stay together in the centre. */
  block?: boolean;
  /** With `block`: icons sit at the two edges and the label is centred between them. */
  spread?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  block = false,
  spread = false,
  iconStart,
  iconEnd,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "pressable button-3d relative inline-flex items-center justify-center whitespace-nowrap rounded-full disabled:cursor-not-allowed disabled:opacity-60",
        variantClass[variant],
        sizeClass[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {iconStart}
      <span className={cn(spread && "flex-1 text-center")}>{children}</span>
      {iconEnd}
    </button>
  );
}
