import { STORAGE_KEYS, type StoragePort } from "../platform/storage";
import type { Theme } from "../core/types";

const DEFAULT_THEME: Theme = "dark";

export function loadTheme(storage: StoragePort): Theme {
  const saved = storage.get(STORAGE_KEYS.theme);
  return saved === "light" || saved === "dark" ? saved : DEFAULT_THEME;
}

/** <html class="dark"> 를 켜고 끈다 — Tailwind의 dark: 변형이 이 클래스를 따른다 */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function toggleTheme(current: Theme, storage: StoragePort): Theme {
  const next: Theme = current === "dark" ? "light" : "dark";
  storage.set(STORAGE_KEYS.theme, next);
  applyTheme(next);
  return next;
}
