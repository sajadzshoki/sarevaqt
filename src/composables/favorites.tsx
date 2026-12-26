import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { useToast } from "@/components/base/Toast";
import { favoritesService } from "@/services";
import { t } from "@/i18n";
import { loginPath } from "@/lib/routes";
import { useSession } from "./session";

const EMPTY_FAVORITES: ReadonlySet<string> = new Set();

interface FavoritesContextValue {
  favorites: ReadonlySet<string>;
  toggle: (businessId: string) => void;
}

interface FavoritesState {
  /** Prevents one account's ids being rendered while the next account loads. */
  ownerId: string | null;
  values: ReadonlySet<string>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/** Favourites are shared between the Home list and the Business page (rules §6). */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const userId = session.userId;
  const currentUserRef = useRef(userId);
  const [state, setState] = useState<FavoritesState>({ ownerId: null, values: EMPTY_FAVORITES });
  const favorites = state.ownerId === userId ? state.values : EMPTY_FAVORITES;

  useEffect(() => {
    let active = true;
    currentUserRef.current = userId;
    if (!userId) {
      // Deriving an empty set already hides the previous account during render.
      void Promise.resolve().then(() => {
        if (active) setState({ ownerId: null, values: EMPTY_FAVORITES });
      });
      return () => { active = false; };
    }
    void Promise.resolve()
      .then(() => favoritesService.list())
      .then((next) => {
        if (active) setState({ ownerId: userId, values: new Set(next) });
      })
      .catch(() => {
        if (active) setState({ ownerId: userId, values: EMPTY_FAVORITES });
      });
    return () => { active = false; };
  }, [userId]);

  const showGuestLogin = useCallback(() => {
    const returnTo = `${location.pathname}${location.search}`;
    showToast({
      title: t("guest.favoriteLoginTitle"),
      description: t("guest.favoriteLoginDescription"),
      duration: 8000,
      action: {
        label: t("guest.login"),
        onClick: () => navigate(loginPath(returnTo)),
      },
    });
  }, [location.pathname, location.search, navigate, showToast]);

  const toggle = useCallback((businessId: string) => {
    const ownerId = userId;
    if (!ownerId) {
      // The service is also guarded; this branch prevents a guest write entirely.
      showGuestLogin();
      return;
    }

    setState((current) => {
      const values = new Set(current.ownerId === ownerId ? current.values : EMPTY_FAVORITES);
      if (!values.delete(businessId)) values.add(businessId);
      return { ownerId, values };
    });

    void Promise.resolve()
      .then(() => favoritesService.toggle(businessId))
      .then((next) => {
        if (currentUserRef.current === ownerId) setState({ ownerId, values: new Set(next) });
      })
      .catch((reason: unknown) => {
        if (currentUserRef.current !== ownerId) return;
        const message = reason instanceof Error ? reason.message : "";
        if (message === "auth:login_required" || message.includes("401")) {
          showGuestLogin();
          return;
        }
        showToast({ title: t("common.error"), tone: "danger" });
        // Reconcile with the service after a failed optimistic update.
        void Promise.resolve()
          .then(() => favoritesService.list())
          .then((next) => {
            if (currentUserRef.current === ownerId) setState({ ownerId, values: new Set(next) });
          })
          .catch(() => undefined);
      });
  }, [userId, showGuestLogin, showToast]);

  const value = useMemo(() => ({ favorites, toggle }), [favorites, toggle]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used inside FavoritesProvider");
  return context;
}
