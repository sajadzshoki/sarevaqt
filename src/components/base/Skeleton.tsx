import { cn } from "@/utils/cn";

interface SkeletonProps {
  className?: string;
  /** Opt in to the Phase 2 opacity pulse; route loading keeps its static appearance. */
  pulse?: boolean;
}

/** Surface-shaped loading placeholder with optional opacity-only pulsing. */
export function Skeleton({ className, pulse = false }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("block rounded-md bg-gradient-placeholder opacity-70", pulse && "skeleton-pulse", className)}
    />
  );
}
