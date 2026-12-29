import { IconMapPin, IconStarFilled } from "@tabler/icons-react";
import { t } from "@/i18n";
import { cn } from "@/utils/cn";
import { BrandMark } from "./BrandMark";
import { Button } from "./Button";
import { FavoriteButton } from "./FavoriteButton";
import { Photo } from "./Photo";
import noBusinessPhotoImage from "@/assets/media/illustrations/no-business-photo.webp";

interface BusinessCardProps {
  name: string;
  imageUrl: string;
  /** Optional public logo; the shared brand mark is the fallback. */
  logoUrl?: string;
  /** Already formatted, e.g. «۴٫۹». */
  rating: string;
  ratingLabel: string;
  /** Already formatted, e.g. «۱٫۶ کیلومتر». */
  distance: string;
  /** Public service names; the visible list is clamped to two lines. */
  services?: string[];
  /** Server-provided current open state. */
  isOpen?: boolean;
  favorite: boolean;
  onToggleFavorite: () => void;
  onOpen: () => void;
  /** This card's photo is the shared element that grows into the business cover. */
  sharedCover?: boolean;
  /** Optional footer action (e.g. rebook); clicking it does not open the card. */
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * The whole card opens the business; the name is a real button for keyboard and screen readers
 * (its click bubbles to the card). The heart stops propagation.
 */
export function BusinessCard({
  name,
  imageUrl,
  logoUrl,
  rating,
  ratingLabel,
  distance,
  services = [],
  isOpen,
  favorite,
  onToggleFavorite,
  onOpen,
  sharedCover = false,
  actionLabel,
  onAction,
}: BusinessCardProps) {
  const serviceLabel = services.join(t("common.listSeparator"));
  return (
    <article
      onClick={onOpen}
      className="business-card-3d flex h-full w-full flex-col cursor-pointer overflow-hidden rounded-lg bg-gradient-card"
    >
      <div className={cn("relative business-card-photo", sharedCover && "vt-cover")}>
        <Photo src={imageUrl} eager={sharedCover} className="size-full" emptyImage={noBusinessPhotoImage} />
        {/* Same shade on every photo, so the rating reads the same on a bright salon and a dark gym. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-photo" />
        <span
          role="img"
          aria-label={ratingLabel}
          className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-full bg-scrim px-2 py-0.5 text-small font-bold text-on-primary"
        >
          <IconStarFilled className="icon-sm text-rating" aria-hidden="true" />
          {rating}
        </span>
        <div className="absolute end-2 top-2">
          <FavoriteButton active={favorite} onToggle={onToggleFavorite} size="sm" />
        </div>
      </div>
      <div className="relative flex flex-1 flex-col p-3">
        {/* The logo belongs to the title row only; metadata starts below it. */}
        <div className="flex items-center gap-2">
          <BrandMark src={logoUrl} size="xs" />
          <h3 className="min-w-0 flex-1 truncate text-body font-bold text-text">
            {/* The ::after stretches the button over the text block (44px+ target). */}
            <button type="button" className="after:absolute after:inset-0">
              {name}
            </button>
          </h3>
        </div>
        <div className="mt-1.5 flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1">
          <p className="flex min-w-0 items-center gap-1 text-small text-text-muted">
            <IconMapPin className="icon-sm shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{distance}</span>
          </p>
          {isOpen != null ? (
            <span className={cn("inline-flex items-center gap-1 text-small font-bold", isOpen ? "text-success" : "text-danger")}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {t(isOpen ? "business.card.openNow" : "business.card.closedNow")}
            </span>
          ) : null}
        </div>
        <div className="mt-1 min-h-10">
          {serviceLabel ? (
            <p className="line-clamp-2 text-small leading-5 text-text-muted" title={serviceLabel} aria-label={serviceLabel}>
              {serviceLabel}
            </p>
          ) : null}
        </div>
        {actionLabel && onAction ? (
          <div className="relative z-10 mt-2">
            <Button size="sm" block onClick={(event) => { event.stopPropagation(); onAction(); }}>
              {actionLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
