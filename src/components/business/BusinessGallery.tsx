import { IconPhoto } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { Photo } from "@/components/base/Photo";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { BusinessDetail } from "@/types/models";
import { cn } from "@/utils/cn";

interface BusinessGalleryProps {
  gallery: BusinessDetail["gallery"];
  name: string;
  eager?: boolean;
  className?: string;
  imageClassName?: string;
}

/** Touch-swipe business photos with stable position dots and a live counter. */
export function BusinessGallery({ gallery, name, eager = false, className, imageClassName }: BusinessGalleryProps) {
  const images = gallery.images?.length ? gallery.images : [gallery.coverUrl];
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const currentIndex = Math.min(index, images.length - 1);

  const swipe = (delta: number) => {
    if (Math.abs(delta) < 40 || images.length < 2) return;
    const direction = delta < 0 ? 1 : -1;
    setIndex((current) => {
      const base = Math.min(current, images.length - 1);
      return (base + direction + images.length) % images.length;
    });
  };

  return (
    <div
      className={cn("relative size-full touch-pan-y overflow-hidden", className)}
      onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (start == null) return;
        swipe((event.changedTouches[0]?.clientX ?? start) - start);
      }}
      onTouchCancel={() => { touchStart.current = null; }}
      aria-label={t("business.gallery.label", { name })}
    >
      <div
        dir="ltr"
        className="flex size-full transition-transform"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {images.map((src, imageIndex) => (
          <div key={`${src}-${imageIndex}`} className="size-full shrink-0">
            <Photo
              src={mediaUrl(src)}
              alt={imageIndex === currentIndex ? name : ""}
              eager={eager && imageIndex === 0}
              className="size-full"
              imageClassName={imageClassName}
            />
          </div>
        ))}
      </div>

      <span className="absolute bottom-20 end-4 inline-flex items-center gap-1.5 rounded-full bg-scrim px-3 py-1 text-small font-bold text-on-primary" aria-live="polite">
        <IconPhoto className="icon-sm" aria-hidden="true" />
        {t("business.imageCounter", {
          current: formatNumber(currentIndex + 1),
          total: formatNumber(images.length),
        })}
      </span>

      {images.length > 1 ? (
        <div role="group" aria-label={t("business.gallery.positions")} className="absolute inset-x-0 bottom-9 mx-auto flex w-fit justify-center gap-1.5 rounded-full bg-scrim px-2">
          {images.map((src, imageIndex) => (
            <button
              key={`${src}-dot-${imageIndex}`}
              type="button"
              aria-label={t("business.gallery.goTo", { index: formatNumber(imageIndex + 1) })}
              aria-pressed={imageIndex === currentIndex}
              onClick={() => setIndex(imageIndex)}
              className="pressable grid size-11 place-items-center rounded-full"
            >
              <span
                className={cn(
                  "size-2 rounded-full transition-motion",
                  imageIndex === currentIndex ? "bg-accent ring-2 ring-white/70" : "bg-white/60",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
