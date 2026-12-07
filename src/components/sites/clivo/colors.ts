type Hsl = { hue: number; saturation: number; lightness: number };

function rgb(hex: string) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

export function toHsl(hex: string): Hsl {
  const [r, g, b] = rgb(hex);
  const high = Math.max(r, g, b),
    low = Math.min(r, g, b);
  const span = high - low,
    lightness = (low + high) / 2;
  if (!span) return { hue: 0, saturation: 0, lightness };
  const sector = high === r ? (g - b) / span : high === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return {
    hue: (sector * 60 + 360) % 360,
    saturation: span / (1 - Math.abs(2 * lightness - 1)),
    lightness,
  };
}

export function fromHsl(hue: number, saturation: number, lightness: number) {
  const amplitude = saturation * Math.min(lightness, 1 - lightness);
  const channels = [0, 8, 4].map((offset) => {
    const k = (offset + hue / 30) % 12;
    const channel = lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(channel * 255)
      .toString(16)
      .padStart(2, "0");
  });
  return "#" + channels.join("");
}

export function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function foreground(background: string) {
  const light = luminance(background);
  return contrast(light, 1) > contrast(light, luminance("#111316")) ? "#ffffff" : "#111316";
}

export function contrastingAccent(base: string, background: string, minimum = 4.5) {
  const { hue, saturation, lightness } = toHsl(base);
  const behind = luminance(background);
  const direction = behind < 0.3 ? 0.015 : -0.015;
  let color = base,
    level = lightness;
  while (contrast(luminance(color), behind) < minimum) {
    const next = Math.max(0, Math.min(1, level + direction));
    if (next === level) break;
    level = next;
    color = fromHsl(hue, saturation, level);
  }
  return color;
}

export function surfaceColors(tint: string, dark: boolean) {
  const { hue, saturation } = toHsl(tint);
  const groundSaturation = Math.min(0.28, saturation);
  const cardSaturation = Math.min(
    0.14,
    Math.max(Math.min(groundSaturation, 0.09), groundSaturation * 0.55),
  );
  const card = fromHsl(hue, dark ? cardSaturation * 0.8 : cardSaturation, dark ? 0.105 : 0.93);
  return {
    "--ground": fromHsl(
      hue,
      dark ? groundSaturation * 0.7 : groundSaturation,
      dark ? 0.062 : 0.899,
    ),
    "--card": card,
    "--card-2": fromHsl(hue, dark ? cardSaturation * 0.8 : cardSaturation, dark ? 0.142 : 0.962),
    "--muted": fromHsl(hue, Math.min(groundSaturation, dark ? 0.1 : 0.12), dark ? 0.66 : 0.36),
    "--card-glass": card + "b8",
  };
}
