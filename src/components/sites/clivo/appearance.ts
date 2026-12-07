import palettes from "./data/palettes.json";
import { useSyncExternalStore } from "react";
import { contrastingAccent, foreground, fromHsl, luminance, surfaceColors, toHsl } from "./colors";

export const defaultAppearance = {
  theme: "light",
  preset: "signal",
  primary: "",
  secondary: "",
  tint: "",
  text: "M",
  glow: 0,
  head: "urbanist",
  surface: "solid",
  radius: 22,
  density: "comfortable",
  ring: 2,
  motion: "full",
};
export type Appearance = typeof defaultAppearance;
export const paletteChoices = palettes as Record<string, Record<string, string>>;

const systemTheme = () => matchMedia("(prefers-color-scheme: dark)");
function subscribeTheme(listener: () => void) {
  const media = systemTheme();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
export function useDarkMode(theme: string) {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => systemTheme().matches,
    () => false,
  );
  return theme === "dark" || (theme === "system" && dark);
}

export function applyAppearance(prefs: Appearance) {
  const root = document.documentElement;
  const dark = prefs.theme === "dark" || (prefs.theme === "system" && systemTheme().matches);
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.density = prefs.density;
  root.dataset.surface = prefs.surface;
  root.dataset.motion = prefs.motion;
  const palette = paletteChoices[prefs.preset] ?? paletteChoices.signal;
  for (const [name, value] of Object.entries(palette)) root.style.setProperty(name, value);
  for (const mode of ["l", "d"]) {
    const background = mode === "l" ? "#e9edf1" : "#181c20";
    const primary = prefs.primary || palette["--accent-" + mode];
    const secondary = prefs.secondary || palette["--accent2-" + mode];
    const opacity = mode === "l" ? "1f" : "33";
    if (prefs.primary) {
      const { hue, saturation, lightness } = toHsl(primary);
      const hoverLightness = Math.max(
        0,
        Math.min(1, lightness + (luminance(primary) < 0.3 ? 0.08 : -0.08)),
      );
      root.style.setProperty("--accent-" + mode, primary);
      root.style.setProperty("--on-accent-" + mode, foreground(primary));
      root.style.setProperty("--accent-text-" + mode, contrastingAccent(primary, background));
      root.style.setProperty("--accent-hover-" + mode, fromHsl(hue, saturation, hoverLightness));
      root.style.setProperty("--accent-tint-" + mode, primary + opacity);
    }
    if (prefs.secondary) {
      root.style.setProperty("--accent2-" + mode, secondary);
      root.style.setProperty("--on-accent2-" + mode, foreground(secondary));
      root.style.setProperty("--accent2-text-" + mode, contrastingAccent(secondary, background));
      root.style.setProperty("--accent2-tint-" + mode, secondary + opacity);
    }
    if (prefs.primary || prefs.secondary || prefs.tint) {
      const swatch = toHsl(secondary);
      const railTint = swatch.saturation < 0.1 && prefs.tint ? toHsl(prefs.tint) : swatch;
      const saturation = Math.min(0.24, railTint.saturation * 0.55);
      const rail = fromHsl(
        railTint.hue,
        mode === "l" ? saturation : saturation * 0.8,
        mode === "l" ? 0.09 : 0.035,
      );
      const selected = contrastingAccent(primary, rail, 3);
      root.style.setProperty("--rail-" + mode, rail);
      root.style.setProperty("--accent-rail-" + mode, selected);
      root.style.setProperty("--on-accent-rail-" + mode, foreground(selected));
    }
  }
  const scale: Record<string, string> = { S: ".9", M: "1", L: "1.12", XL: "1.25" };
  root.style.setProperty("--text-scale", scale[prefs.text] ?? "1");
  root.style.setProperty("--radius", prefs.radius + "px");
  root.style.setProperty("--radius-sm", prefs.radius / 2 + "px");
  root.style.setProperty("--ring-w", prefs.ring + "px");
  root.style.setProperty("--glow", String(prefs.glow / 100));
  root.style.setProperty(
    "--font-head",
    prefs.head === "oswald" ? '"Oswald", var(--font)' : "var(--font)",
  );
  if (prefs.tint) {
    for (const [key, value] of Object.entries(surfaceColors(prefs.tint, dark)))
      root.style.setProperty(key, value);
  } else {
    ["--ground", "--card", "--card-2", "--card-glass", "--muted"].forEach((key) =>
      root.style.removeProperty(key),
    );
  }
  try {
    const tokens = Object.fromEntries(
      Array.from(root.style)
        .filter((key) => key.startsWith("--"))
        .map((key) => [key, root.style.getPropertyValue(key)]),
    );
    localStorage.setItem("clivo:appearance-css", JSON.stringify(tokens));
  } catch {
    /* Color choices still apply in this tab. */
  }
}
