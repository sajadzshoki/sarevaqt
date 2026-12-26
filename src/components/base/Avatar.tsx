import { useState } from "react";
import { avatarGradientFor, avatarInitial } from "@/lib/avatar";
import { mediaUrl } from "@/lib/media";
import { cn } from "@/utils/cn";

interface AvatarProps {
  src?: string | null;
  /** Stable account identity used for the fallback gradient. */
  userId?: string | null;
  name?: string | null;
  phone?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  alt?: string;
  eager?: boolean;
}

const sizes = {
  sm: "size-12",
  md: "size-14",
  lg: "size-20",
  xl: "size-24",
} as const;

/**
 * Person avatar with an uploaded-image path and a stable gradient/initial fallback.
 * No random value is generated during render, so the fallback does not flicker.
 */
export function Avatar({
  src,
  userId,
  name,
  phone,
  size = "md",
  className,
  alt = "",
  eager = false,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const identity = userId || phone || name || "guest";
  const initial = avatarInitial(name, phone);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-2 text-white shadow-card",
        sizes[size],
        className,
      )}
      style={showImage ? undefined : { backgroundImage: avatarGradientFor(identity) }}
      data-avatar={showImage ? "image" : "fallback"}
    >
      {showImage ? (
        <img
          src={mediaUrl(src!)}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding={eager ? "sync" : "async"}
          className="size-full object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span className="text-2xl font-extrabold leading-none" aria-hidden="true">
          {initial}
        </span>
      )}
    </span>
  );
}
