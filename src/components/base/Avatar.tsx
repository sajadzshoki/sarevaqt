import { IconUser } from "@tabler/icons-react";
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
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  alt?: string;
  eager?: boolean;
}

const sizes = {
  // xs (38px) matches the header role-switch height; callers keep the
  // 44px touch target on their own button (see ProfileMenuButton).
  xs: "size-9.5",
  sm: "size-11",
  md: "size-14",
  lg: "size-20",
  xl: "size-24",
} as const;

const initialText = {
  xs: "text-xl",
  sm: "text-xl",
  md: "text-2xl",
  lg: "text-3xl",
  xl: "text-4xl",
} as const;

/**
 * Person avatar with an uploaded-image path and a stable token-gradient
 * fallback. Always a perfect circle at a fixed size (sm is 44px, the minimum;
 * xs is 38px for height parity with the header role switch)
 * touch target); a name shows its first letter, otherwise a user icon.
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
  const initial = avatarInitial(name);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-2 text-on-primary shadow-card",
        sizes[size],
        className,
        // After className so callers' rounded-* utilities can never un-circle it.
        "rounded-full",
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
      ) : initial ? (
        <span className={cn("font-extrabold leading-none", initialText[size])} aria-hidden="true">
          {initial}
        </span>
      ) : (
        <IconUser className={size === "lg" || size === "xl" ? "icon-xl" : "icon-lg"} aria-hidden="true" />
      )}
    </span>
  );
}
