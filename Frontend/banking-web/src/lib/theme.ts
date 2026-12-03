// filepath: src/lib/theme.ts
import { useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/lib/constants";

export type Theme = "light" | "dark";

function readStoredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEYS.theme) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

let current: Theme = readStoredTheme();
const listeners = new Set<() => void>();

function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

// Called synchronously from main.tsx before first render (index.html also sets the class early).
export function initTheme(): void {
  applyTheme(current);
}

export function setTheme(theme: Theme): void {
  current = theme;
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    /* storage unavailable: theme still applies for this page load */
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

export function toggleTheme(): void {
  setTheme(current === "dark" ? "light" : "dark");
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  return current;
}

export function useTheme(): { theme: Theme; toggle: () => void } {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { theme, toggle: toggleTheme };
}
