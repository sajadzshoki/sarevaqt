import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { favoritesService } from "@/services";
import { createResource, useResource } from "./resource";

const resource = createResource(() => favoritesService.list());

interface FavoritesContextValue {
  favorites: ReadonlySet<string>;
  toggle: (businessId: string) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

/** Favourites are shared between the Home list and the Business page (rules §6). */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const initial = useResource(resource);
  const [favorites, setFavorites] = useState<ReadonlySet<string>>(() => new Set(initial));

  const toggle = useCallback((businessId: string) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (!next.delete(businessId)) next.add(businessId);
      return next;
    });
    void favoritesService.toggle(businessId);
  }, []);

  const value = useMemo(() => ({ favorites, toggle }), [favorites, toggle]);
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error("useFavorites must be used inside FavoritesProvider");
  return context;
}
