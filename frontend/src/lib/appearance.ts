/**
 * Light / dark / high-contrast themes from the Nitrile Comfort design system.
 * The choice is set on <html> (data-theme, data-contrast) and remembered in
 * this browser only. Without a saved choice it follows the device.
 */

export type ThemeChoice = "auto" | "light" | "dark";
export type ContrastChoice = "standard" | "high";
export type Appearance = { theme: ThemeChoice; contrast: ContrastChoice };

const STORAGE_KEY = "labfetch-appearance";
const DEFAULT_APPEARANCE: Appearance = { theme: "auto", contrast: "standard" };

export function readAppearance(): Appearance {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<Appearance> | null;
    return {
      theme: saved?.theme === "light" || saved?.theme === "dark" ? saved.theme : "auto",
      contrast: saved?.contrast === "high" ? "high" : "standard",
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function applyAppearance(appearance: Appearance) {
  const root = document.documentElement;
  if (appearance.theme === "auto") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", appearance.theme);
  // "standard" leaves the device's own "more contrast" setting in charge.
  if (appearance.contrast === "high") root.setAttribute("data-contrast", "high");
  else root.removeAttribute("data-contrast");
}

export function saveAppearance(appearance: Appearance) {
  applyAppearance(appearance);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
  } catch {
    // Private windows can block storage; the choice then lasts until the page closes.
  }
}
