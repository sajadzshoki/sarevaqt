import { useCallback, useEffect, useSyncExternalStore } from "react";
import { runTransition } from "./motion";

export type Theme = "light" | "dark";

const STORAGE_KEY = "sarevaqt:theme";
let currentTheme: Theme = "light";
const listeners = new Set<() => void>();

function storedTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

currentTheme = storedTheme();

function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  // Browser chrome (the Android status bar) follows the page background token.
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(root).getPropertyValue("--color-bg").trim();
}

function setTheme(theme: Theme): void {
  currentTheme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // The in-memory theme still works when storage is unavailable.
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Shared theme store: every header toggle stays synchronized with the app shell. */
export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(subscribe, () => currentTheme, () => "light" as Theme);

  // First paint. Later changes are also written inside the transition.
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    runTransition("theme", () => setTheme(next));
  }, [theme]);

  return [theme, toggle];
}
