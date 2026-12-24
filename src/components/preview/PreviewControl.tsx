import {
  IconAdjustmentsHorizontal,
  IconBuildingStore,
  IconHome,
  IconLayoutDashboard,
  IconMoon,
  IconSun,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useState } from "react";
import { t, type MessageKey } from "@/i18n";
import type { Theme } from "@/lib/useTheme";
import type { Screen } from "@/screens/types";
import { cn } from "@/utils/cn";

const screens: { id: Screen; labelKey: MessageKey; icon: Icon }[] = [
  { id: "home", labelKey: "preview.home", icon: IconHome },
  { id: "business", labelKey: "preview.business", icon: IconBuildingStore },
  { id: "manage", labelKey: "preview.manage", icon: IconLayoutDashboard },
];

// Panel radius md with 4px padding nests radius-sm items.
const itemClass = "flex min-h-11 items-center gap-2 rounded-sm px-3 text-small text-on-tool";

interface PreviewControlProps {
  screen: Screen;
  onScreenChange: (screen: Screen) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

/**
 * Not part of the app: a neutral floating control to switch between the three screens
 * and toggle light/dark. Collapsed on phones, open where there is room beside the app.
 * It keeps its own view-transition name, so it stays still while the app changes behind it.
 */
export function PreviewControl({ screen, onScreenChange, theme, onToggleTheme }: PreviewControlProps) {
  const [open, setOpen] = useState(() => window.matchMedia("(min-width: 40rem)").matches);
  const ThemeIcon = theme === "dark" ? IconSun : IconMoon;

  return (
    <aside aria-label={t("preview.label")} className="vt-tool fixed end-0 top-1/2 z-50 -translate-y-1/2">
      {open ? (
        <div className="me-2 flex flex-col gap-0.5 rounded-md bg-tool p-1">
          {screens.map(({ id, labelKey, icon: ScreenIcon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={screen === id}
              onClick={() => onScreenChange(id)}
              className={cn(itemClass, screen === id && "bg-tool-active")}
            >
              <ScreenIcon className="icon-sm" aria-hidden="true" />
              {t(labelKey)}
            </button>
          ))}
          <button type="button" onClick={onToggleTheme} className={itemClass}>
            <ThemeIcon className="icon-sm" aria-hidden="true" />
            {t(theme === "dark" ? "preview.light" : "preview.dark")}
          </button>
          <button type="button" onClick={() => setOpen(false)} className={itemClass}>
            <IconX className="icon-sm" aria-hidden="true" />
            {t("preview.close")}
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={t("preview.open")}
          onClick={() => setOpen(true)}
          className="flex size-11 items-center justify-end text-on-tool"
        >
          {/* A slim tab on the screen edge; the button itself keeps a 44px touch target. */}
          <span className="flex h-11 w-6 items-center justify-center rounded-s-md bg-tool">
            <IconAdjustmentsHorizontal className="icon-sm" aria-hidden="true" />
          </span>
        </button>
      )}
    </aside>
  );
}
