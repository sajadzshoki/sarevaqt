import { IconPhoto } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { Photo } from "@/components/base/Photo";
import noBusinessPhotoImage from "@/assets/media/illustrations/no-business-photo.webp";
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

/** Native RTL touch gallery with snap scrolling and every position dot visible. */
export function BusinessGallery({ gallery, name, eager = false, className, imageClassName }: BusinessGalleryProps) {
  // The chosen main display (cover) photo always leads the gallery.
  const images = [...new Set([gallery.coverUrl, ...(gallery.images ?? [])])].filter(Boolean);
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const currentIndex = Math.min(index, images.length - 1);

  const updateIndex = () => {
    const list = listRef.current;
    if (!list) return;
    const bounds = list.getBoundingClientRect();
    const center = bounds.left + bounds.width / 2;
    let closest = 0;
    let distance = Number.POSITIVE_INFINITY;
    Array.from(list.children).forEach((slide, slideIndex) => {
      const rect = slide.getBoundingClientRect();
      const nextDistance = Math.abs(rect.left + rect.width / 2 - center);
      if (nextDistance < distance) { closest = slideIndex; distance = nextDistance; }
    });
    setIndex(closest);
  };

  const goTo = (imageIndex: number) => {
    const slide = listRef.current?.children[imageIndex] as HTMLElement | undefined;
    slide?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
      inline: "start",
    });
    setIndex(imageIndex);
  };

  if (!images.length) {
    return (
      <div
        className={cn("relative size-full overflow-hidden", className)}
        aria-label={t("business.gallery.label", { name })}
        data-business-gallery
      >
        <Photo src="" alt={name} eager={eager} className="size-full" emptyImage={noBusinessPhotoImage} />
      </div>
    );
  }

  return (
    <div
      className={cn("relative size-full overflow-hidden overscroll-x-contain", className)}
      aria-label={t("business.gallery.label", { name })}
      data-business-gallery
    >
      <ul
        ref={listRef}
        dir="rtl"
        onScroll={updateIndex}
        className="no-scrollbar flex size-full snap-x snap-mandatory overflow-x-auto"
      >
        {images.map((src, imageIndex) => (
          <li key={`${src}-${imageIndex}`} className="size-full w-full shrink-0 snap-start">
            <Photo
              src={mediaUrl(src)}
              alt={imageIndex === currentIndex ? name : ""}
              eager={eager && imageIndex === 0}
              className="size-full"
              imageClassName={imageClassName}
            />
          </li>
        ))}
      </ul>

      <span className="absolute bottom-20 end-4 inline-flex items-center gap-1.5 rounded-full bg-scrim px-3 py-1 text-small font-bold text-on-primary" aria-live="polite">
        <IconPhoto className="icon-sm" aria-hidden="true" />
        {t("business.imageCounter", {
          current: formatNumber(currentIndex + 1),
          total: formatNumber(images.length),
        })}
      </span>

      {images.length > 1 ? (
        <div role="group" aria-label={t("business.gallery.positions")} className="absolute inset-x-0 bottom-12 mx-auto flex w-fit justify-center gap-1">
          {images.map((src, imageIndex) => (
            <button
              key={`${src}-dot-${imageIndex}`}
              type="button"
              aria-label={t("business.gallery.goTo", { index: formatNumber(imageIndex + 1) })}
              aria-pressed={imageIndex === currentIndex}
              onClick={() => goTo(imageIndex)}
              className="pressable grid size-6 place-items-center rounded-full"
            >
              <span
                className={cn(
                  "size-2 rounded-full shadow-sm ring-1 ring-black/50 transition-motion",
                  imageIndex === currentIndex ? "bg-accent ring-2 ring-white/70" : "bg-white",
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
