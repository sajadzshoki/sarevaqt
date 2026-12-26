import { IconArrowRight } from "@tabler/icons-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/base/IconButton";
import { NotificationsButton, RoleSwitch, ThemeToggleButton } from "@/components/base/HeaderControls";
import { t } from "@/i18n";
import { useScrolledPast } from "@/lib/useScrolledPast";
import { cn } from "@/utils/cn";

type Accessory = ReactNode | ((scrolled: boolean) => ReactNode);

interface PageHeaderProps {
  /** A string becomes the page heading; a node can be used for a logo or custom title. */
  title?: ReactNode;
  description?: ReactNode;
  onBack?: () => void;
  leading?: Accessory;
  trailing?: Accessory;
  /** Business cover mode: fixed over the photo, with a glass title after scrolling. */
  overlay?: boolean;
  /** Home's centered logo moves right as the page scrolls. */
  home?: boolean;
  /** The cover owns its sentinel; other headers use the shared top-of-page sentinel. */
  scrolled?: boolean;
  notificationDot?: boolean;
  showNotifications?: boolean;
  titleClassName?: string;
  className?: string;
}

function accessoryContent(accessory: Accessory | undefined, scrolled: boolean): ReactNode {
  return typeof accessory === "function" ? accessory(scrolled) : accessory;
}

/**
 * One mobile header for customer, business and staff screens. The glass layer
 * appears after the page sentinel leaves the viewport; the cover can supply
 * its own sentinel through `scrolled`. Notifications and the owner/staff
 * workspace switch are shared rather than recreated by every screen.
 */
export function PageHeader({
  title,
  description,
  onBack,
  leading,
  trailing,
  overlay = false,
  home = false,
  scrolled,
  notificationDot = false,
  showNotifications = true,
  titleClassName,
  className,
}: PageHeaderProps) {
  const [sentinelRef, observedScrolled] = useScrolledPast<HTMLSpanElement>();
  const [logoOffset, setLogoOffset] = useState(0);
  const homeBarRef = useRef<HTMLDivElement>(null);
  const homeLogoRef = useRef<HTMLDivElement>(null);
  const glass = scrolled ?? observedScrolled;
  const coverTitle = overlay && typeof title === "string";

  useEffect(() => {
    if (!home) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bar = homeBarRef.current;
      const logo = homeLogoRef.current;
      if (!bar || !logo) return;
      // The logo starts centered and finishes flush with the physical right
      // page-padding edge. Measure instead of using a small hard-coded nudge.
      const distance = Math.max(0, (bar.clientWidth - logo.offsetWidth) / 2);
      setLogoOffset(Math.min(window.scrollY / 160, 1) * distance);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [home]);

  const back = onBack ? (
    <IconButton
      label={t("common.back")}
      variant={overlay ? "scrim" : "plain"}
      onSurface={overlay ? glass : undefined}
      onClick={onBack}
      className={overlay ? undefined : "-ms-2"}
    >
      <IconArrowRight className="icon-lg" aria-hidden="true" />
    </IconButton>
  ) : null;
  const leadingContent = back ?? accessoryContent(leading, glass);
  const trailingContent = accessoryContent(trailing, glass);
  const controls = (
    <span className="flex shrink-0 items-center gap-1">
      {showNotifications ? <NotificationsButton dot={notificationDot} overPhoto={overlay} onSurface={glass} /> : null}
      <ThemeToggleButton overPhoto={overlay} onSurface={glass} />
      <RoleSwitch overPhoto={overlay} onSurface={glass} />
      {trailingContent ? <span className="flex items-center">{trailingContent}</span> : null}
    </span>
  );
  const sentinel = scrolled === undefined ? (
    <span
      ref={sentinelRef}
      aria-hidden="true"
      data-header-sentinel
      className="pointer-events-none absolute inset-x-0 top-0 h-px"
    />
  ) : null;
  const glassLayer = (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 border-b border-border bg-glass shadow-float backdrop-blur-glass transition-motion",
        !glass && "opacity-0",
      )}
    />
  );

  if (home) {
    return (
      <>
        {sentinel}
        <header className={cn("sticky top-0 z-30 -mx-4", className)}>
          {glassLayer}
          <div className="relative px-4 pb-3 pt-safe">
            <div ref={homeBarRef} className="relative flex min-h-12 items-center">
              <div className="absolute end-0 flex items-center">{controls}</div>
              <div
                ref={homeLogoRef}
                data-home-logo
                className="mx-auto will-change-transform"
                style={{
                  transform: `translateX(${logoOffset}px)`,
                  transition: "transform var(--duration-base) var(--ease-out)",
                }}
              >
                {title}
              </div>
            </div>
          </div>
        </header>
      </>
    );
  }

  return (
    <>
      {sentinel}
      <header
        className={cn(
          "z-30",
          overlay
            ? "vt-header fixed inset-x-0 top-0 mx-auto w-full max-w-app"
            : "sticky top-0 -mx-4",
          className,
        )}
      >
        {glassLayer}
        <div className={cn("relative px-4 pb-2.5 pt-safe", !overlay && "pb-3")}>
          <div className="relative flex items-center gap-2">
            {leadingContent ? <span className="shrink-0">{leadingContent}</span> : null}
            {title != null ? (
              <div
                aria-hidden={coverTitle && !glass ? true : undefined}
                className={cn(
                  "min-w-0 flex-1",
                  titleClassName,
                  coverTitle && "pointer-events-none absolute inset-x-28 inset-y-0 flex items-center justify-center",
                  coverTitle && !glass && "translate-y-1 opacity-0",
                )}
              >
                {typeof title === "string" && !coverTitle ? (
                  <h1 className="text-section text-text">{title}</h1>
                ) : coverTitle ? (
                  <p className="truncate text-section text-text">{title}</p>
                ) : (
                  <div>{title}</div>
                )}
                {description ? <p className="mt-1 text-small text-text-muted">{description}</p> : null}
              </div>
            ) : null}
            <span className={cn("ms-auto", title == null && "ms-auto")}>{controls}</span>
          </div>
        </div>
      </header>
    </>
  );
}
