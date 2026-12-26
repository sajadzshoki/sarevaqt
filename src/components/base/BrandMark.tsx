import { IconFlower } from "@tabler/icons-react";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

interface BrandMarkProps {
  shape?: "tile" | "circle";
  size?: "xs" | "sm" | "md" | "lg";
  /** API-style /media path, bundled asset URL, or data URL. */
  src?: string | null;
  className?: string;
}

/** Business logo on the brand gradient, with the existing flower as fallback. */
export function BrandMark({ shape = "tile", size, src, className }: BrandMarkProps) {
  const sizeClass = size === "xs"
    ? "size-6"
    : size === "sm"
      ? "size-9"
      : size === "md"
      ? "size-12"
      : size === "lg"
        ? "size-16"
        : shape === "circle" ? "size-14" : "size-16";
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-gradient-brand text-on-primary shadow-card",
        shape === "circle" ? "rounded-full" : "rounded-md",
        sizeClass,
        className,
      )}
    >
      {src ? (
        <img src={mediaUrl(src)} alt="" className="size-full object-cover" />
      ) : (
        <IconFlower className={size === "xs" ? "icon-sm" : size === "sm" ? "icon-md" : "icon-xl"} aria-hidden="true" />
      )}
    </span>
  );
}
