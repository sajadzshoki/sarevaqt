import type { Key, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface CarouselProps<T> {
  items: readonly T[];
  renderItem: (item: T, index: number) => ReactNode;
  getKey?: (item: T, index: number) => Key;
  label?: string;
  className?: string;
  itemClassName?: string;
}

/** One native touch carousel for every Home collection: RTL, swipe and snap. */
export function Carousel<T>({ items, renderItem, getKey, label, className, itemClassName }: CarouselProps<T>) {
  return (
    <ul
      dir="rtl"
      aria-label={label}
      data-carousel
      className={cn(
        "no-scrollbar -mx-4 -my-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-3 pb-5",
        className,
      )}
    >
      {items.map((item, index) => (
        <li key={getKey?.(item, index) ?? index} className={cn("flex shrink-0 snap-start", itemClassName)}>
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  );
}
