import { useRef, useState } from "react";
import { IconGradients } from "@/components/base/IconGradients";
import { PreviewControl } from "@/components/preview/PreviewControl";
import { business, home } from "@/data";
import { runTransition, supportsViewTransitions } from "@/lib/motion";
import { useTheme } from "@/lib/useTheme";
import { BusinessScreen } from "@/screens/BusinessScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { ManageScreen } from "@/screens/ManageScreen";
import type { Screen } from "@/screens/types";

// Position in this list decides whether a change reads as forward or back.
const screenOrder: Screen[] = ["home", "business", "manage"];
const initialFavorites = home.nearbyBusinesses.filter((item) => item.isFavorite).map((item) => item.id);

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  // Screens that have been left once: their entrance (stagger, count-up, chart) does not replay.
  const [seen, setSeen] = useState<ReadonlySet<Screen>>(() => new Set());
  const [theme, toggleTheme] = useTheme();
  const [favorites, setFavorites] = useState<ReadonlySet<string>>(() => new Set(initialFavorites));
  const homeScroll = useRef(0);

  const navigate = (next: Screen, restoreHomeScroll = false) => {
    if (next === screen) return;
    if (screen === "home") homeScroll.current = window.scrollY;
    const kind = screenOrder.indexOf(next) > screenOrder.indexOf(screen) ? "forward" : "back";
    runTransition(
      kind,
      () => {
        setSeen((current) => new Set(current).add(screen));
        setScreen(next);
      },
      // Back returns to where the card was, so the cover photo can land on it.
      () => window.scrollTo(0, restoreHomeScroll ? homeScroll.current : 0),
    );
  };

  const toggleFavorite = (businessId: string) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (!next.delete(businessId)) next.add(businessId);
      return next;
    });
  };

  // Only «سالن زیبایی آریا» has a page at this stage; other cards lead nowhere.
  const openBusiness = (businessId: string) => {
    if (businessId === business.id) navigate("business");
  };

  const entering = !seen.has(screen);
  // Browsers without View Transitions get a plain fade when the screen changes.
  const fallbackFade = !supportsViewTransitions && seen.size > 0;

  return (
    <>
      <IconGradients />
      <div className="relative mx-auto min-h-dvh w-full max-w-app overflow-x-clip bg-bg bg-gradient-page text-text">
        <div key={screen} data-enter={entering} className={fallbackFade ? "animate-screen" : undefined}>
          {screen === "home" && (
            <HomeScreen
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onOpenBusiness={openBusiness}
              detailBusinessId={business.id}
            />
          )}
          {screen === "business" && (
            <BusinessScreen
              favorite={favorites.has(business.id)}
              onToggleFavorite={() => toggleFavorite(business.id)}
              onBack={() => navigate("home", true)}
            />
          )}
          {screen === "manage" && <ManageScreen entering={entering} />}
        </div>
      </div>
      <PreviewControl
        screen={screen}
        onScreenChange={(next) => navigate(next)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    </>
  );
}
