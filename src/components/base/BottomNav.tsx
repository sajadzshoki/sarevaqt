import type { Icon } from "@tabler/icons-react";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/utils/cn";

export interface NavItem {
  id: string;
  label: string;
  icon: Icon;
  /** Filled version shown in the orb when active; falls back to `icon`. */
  activeIcon?: Icon;
}

interface BottomNavProps {
  label: string;
  items: NavItem[];
  value: string;
  onChange: (id: string) => void;
  /** Search only: slide away on scroll down, return on scroll up. */
  hideOnScroll?: boolean;
}

const BAR_HEIGHT = 66;
const BAR_RADIUS = 33;
const NOTCH_WIDTH = 88;
const NOTCH_DEPTH = 34;
const ORB_SIZE = 52;
const ORB_TOP = -26;
const MIN_CENTER_INSET = 75;
// At the clamp, the notch replaces a tiny part of the top corner join.
// The path below keeps that join valid without moving the 88px notch or orb.
const CENTER_INSET = MIN_CENTER_INSET;
const MOTION_DURATION = 360;
const CURVE = 0.5522847498;

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (time: number) => ((ax * time + bx) * time + cx) * time;
  const sampleY = (time: number) => ((ay * time + by) * time + cy) * time;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x;
    let low = 0;
    let high = 1;
    for (let index = 0; index < 14; index += 1) {
      const time = (low + high) / 2;
      if (sampleX(time) < x) low = time;
      else high = time;
    }
    return sampleY((low + high) / 2);
  };
}

// Same curve as --ease-out; this is the deliberate nav-notch motion exception.
const navEase = cubicBezier(0.22, 1, 0.36, 1);

export function clampNavCenter(center: number, width: number) {
  if (width <= CENTER_INSET * 2) return width / 2;
  return Math.min(Math.max(center, CENTER_INSET), width - CENTER_INSET);
}

/**
 * With equal columns, this symmetric inset puts both edge-item centers on
 * the 75px clamp. It is measured from the bar width, not a breakpoint.
 */
export function navItemsPadding(width: number, count: number) {
  if (width <= 0 || count < 2) return 0;
  const calculated = (count * CENTER_INSET) / (count - 1) - width / (2 * (count - 1));
  return Math.min(width / 2, Math.max(0, calculated));
}

/** One closed pill path with a smooth concave notch in its top edge. */
export function createNavPath(width: number, center: number) {
  const activeCenter = clampNavCenter(center, width);
  const left = activeCenter - NOTCH_WIDTH / 2;
  const right = activeCenter + NOTCH_WIDTH / 2;
  const control = NOTCH_WIDTH * 0.22;
  const rightEnd = width - BAR_RADIUS;
  const h = BAR_HEIGHT;
  const r = BAR_RADIUS;
  const k = CURVE * r;
  // Normally both are 33. At an edge-clamped notch they become 31,
  // allowing the exact 88px notch to meet the rounded end cleanly.
  const topLeft = Math.min(r, Math.max(0, left));
  const topRight = Math.min(r, Math.max(0, width - right));
  const topLeftK = CURVE * topLeft;
  const topRightK = CURVE * topRight;
  return [
    `M ${topLeft} 0`,
    `L ${left} 0`,
    `C ${left + control} 0 ${left + control} ${NOTCH_DEPTH} ${activeCenter} ${NOTCH_DEPTH}`,
    `C ${right - control} ${NOTCH_DEPTH} ${right - control} 0 ${right} 0`,
    `L ${width - topRight} 0`,
    `C ${width - topRight + topRightK} 0 ${width} ${topRight - topRightK} ${width} ${topRight}`,
    `L ${width} ${r}`,
    `C ${width} ${r + k} ${rightEnd + k} ${h} ${rightEnd} ${h}`,
    `L ${r} ${h}`,
    `C ${r - k} ${h} 0 ${r + k} 0 ${r}`,
    `L 0 ${topLeft}`,
    `C 0 ${topLeft - topLeftK} ${topLeft - topLeftK} 0 ${topLeft} 0`,
    "Z",
  ].join(" ");
}

/**
 * Floating RTL navigation with a measured SVG notch and a raised gradient orb.
 * The active item is supplied by the route-owning caller. One rAF loop moves
 * the notch and orb together; reduced-motion users get an immediate jump.
 */
export function BottomNav({ label, items, value, onChange, hideOnScroll = false }: BottomNavProps) {
  const glassFillId = `nav-glass-${useId().replace(/:/g, "")}`;
  const glassSheenId = `nav-sheen-${glassFillId}`;
  const barRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const animationFrame = useRef(0);
  const reducedMotion = useRef(false);
  const [geometry, setGeometry] = useState({ width: 0, center: 0 });
  const geometryRef = useRef(geometry);
  const previousWidth = useRef(0);
  const rawActiveIndex = items.findIndex((item) => item.id === value);
  const hasActive = rawActiveIndex >= 0;
  const activeIndex = Math.max(rawActiveIndex, 0);
  const [scrollHidden, setScrollHidden] = useState(false);
  const lastScrollY = useRef(0);
  const activeId = items[activeIndex]?.id;
  const itemsKey = items.map((item) => item.id).join("|");
  const innerPadding = navItemsPadding(geometry.width, items.length);
  const itemsStyle = { "--nav-items-padding": `${innerPadding}px` } as CSSProperties;

  const commitGeometry = useCallback((next: { width: number; center: number }) => {
    const current = geometryRef.current;
    if (current.width === next.width && current.center === next.center) return;
    geometryRef.current = next;
    setGeometry(next);
  }, []);

  const measure = useCallback((animate: boolean) => {
    const bar = barRef.current;
    const button = itemRefs.current[activeIndex];
    const itemId = itemsKey.split("|")[activeIndex];
    if (!bar || !button || !itemId) return;
    const barBox = bar.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    const width = barBox.width;
    if (!width) return;
    const target = clampNavCenter(buttonBox.left - barBox.left + buttonBox.width / 2, width);
    const current = geometryRef.current;
    if (animationFrame.current) {
      window.cancelAnimationFrame(animationFrame.current);
      animationFrame.current = 0;
    }
    if (current.width !== width || !animate || reducedMotion.current) {
      commitGeometry({ width, center: target });
      return;
    }
    if (Math.abs(current.center - target) < 0.01) {
      commitGeometry({ width, center: target });
      return;
    }
    const from = current.center;
    const startedAt = window.performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / MOTION_DURATION, 1);
      const center = from + (target - from) * navEase(progress);
      commitGeometry({ width, center });
      if (progress < 1) animationFrame.current = window.requestAnimationFrame(tick);
      else animationFrame.current = 0;
    };
    animationFrame.current = window.requestAnimationFrame(tick);
  }, [activeIndex, commitGeometry, itemsKey]);

  const measureRef = useRef(measure);

  useEffect(() => {
    measureRef.current = measure;
    // The first measured width also establishes the dynamic item padding.
    // Re-measure without animation after that layout, then animate only
    // route/active-item changes while the width stays stable.
    const widthChanged = previousWidth.current !== geometry.width;
    previousWidth.current = geometry.width;
    const frame = window.requestAnimationFrame(() => {
      measureRef.current(!widthChanged && geometry.width > 0);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [measure, geometry.width]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    if (typeof ResizeObserver === "undefined") {
      const onResize = () => measureRef.current(false);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }
    const observer = new ResizeObserver(() => measureRef.current(false));
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = query.matches;
    const update = () => {
      reducedMotion.current = query.matches;
      if (query.matches) measureRef.current(false);
    };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => () => {
    if (animationFrame.current) window.cancelAnimationFrame(animationFrame.current);
  }, []);

  useEffect(() => {
    if (!hideOnScroll) {
      lastScrollY.current = window.scrollY;
      return undefined;
    }
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY.current;
      if (y <= 96 || delta < -6) setScrollHidden(false);
      else if (delta > 6) setScrollHidden(true);
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hideOnScroll]);

  const activeItem = items[activeIndex];
  const ActiveIcon = activeItem?.activeIcon ?? activeItem?.icon;
  const moreActive = activeId === "more";

  return (
    <nav
      aria-label={label}
      aria-hidden={scrollHidden && hideOnScroll || undefined}
      dir="rtl"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-app transition-motion",
        scrollHidden && hideOnScroll ? "nav-hidden-shift opacity-0" : "translate-y-0 opacity-100",
      )}
    >
      <span aria-hidden="true" data-nav-fade className="nav-fade pointer-events-none absolute inset-x-0 bottom-0" />
      <div className="relative px-4 pb-safe">
      <div
        ref={barRef}
        className={cn(
          "relative w-full rounded-full nav-bar-size nav-bar-backdrop",
          scrollHidden && hideOnScroll ? "pointer-events-none" : "pointer-events-auto",
        )}
      >
        {!hasActive ? (
          <span aria-hidden="true" className="nav-glass-face absolute inset-0 rounded-full" />
        ) : geometry.width > 0 ? (
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            width="100%"
            height="100%"
            viewBox={`0 0 ${geometry.width} ${BAR_HEIGHT}`}
            preserveAspectRatio="none"
            data-nav-width={geometry.width}
            data-nav-center={geometry.center}
          >
            <defs>
              <linearGradient id={glassFillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--nav-glass-top)" />
                <stop offset="1" stopColor="var(--nav-glass-bottom)" />
              </linearGradient>
              <linearGradient id={glassSheenId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--nav-glass-sheen)" />
                <stop offset="0.26" stopColor="var(--nav-glass-clear)" />
                <stop offset="0.76" stopColor="var(--nav-glass-clear)" />
                <stop offset="1" stopColor="var(--nav-glass-shade)" />
              </linearGradient>
            </defs>
            <path d={createNavPath(geometry.width, geometry.center)} fill={`url(#${glassFillId})`} />
            <path d={createNavPath(geometry.width, geometry.center)} fill={`url(#${glassSheenId})`} />
          </svg>
        ) : null}
        <ul
          className="relative z-10 flex h-full nav-items-padding"
          style={itemsStyle}
          data-nav-padding={innerPadding}
        >
          {items.map((item, index) => {
            const active = hasActive && item.id === activeId;
            const ItemIcon = item.icon;
            return (
              <li key={item.id} className="min-w-0 flex-1">
                <button
                  ref={(element) => { itemRefs.current[index] = element; }}
                  type="button"
                  tabIndex={scrollHidden && hideOnScroll ? -1 : undefined}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onChange(item.id)}
                  className="pressable flex h-full min-h-11 w-full flex-col items-center justify-center gap-0 px-0 pb-0 pt-2"
                >
                  <span className="grid size-6 place-items-center">
                    <ItemIcon
                      className={cn("nav-item-icon", active ? "invisible" : "text-text-muted")}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="flex h-8 w-full items-center justify-center">
                    <span
                      className={cn(
                        "line-clamp-2 break-words text-center text-small leading-4",
                        active ? (item.id === "more" ? "text-primary" : "text-nav-active") : "text-text-muted",
                      )}
                    >
                      {item.label}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {hasActive && geometry.width > 0 && ActiveIcon ? (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute z-20 grid place-items-center rounded-full text-on-primary nav-orb-size nav-orb-3d",
              moreActive ? "bg-gradient-nav-orb-more" : "bg-gradient-nav-orb",
            )}
            style={{
              left: 0,
              top: 0,
              transform: `translate3d(${geometry.center - ORB_SIZE / 2}px, ${ORB_TOP}px, 0)`,
            }}
          >
            <ActiveIcon className="icon-lg text-on-primary" />
          </span>
        ) : null}
      </div>
      </div>
    </nav>
  );
}
