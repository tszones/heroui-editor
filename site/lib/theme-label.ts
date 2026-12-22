/** Picks a readable label colour for a filled control. */

/** Lightness and luminance of the two label colours, both without chroma. */
const DARK = { l: 0.12, luminance: 0.0017 };
const LIGHT = { l: 0.99, luminance: 0.97 };
const TARGET = 4.55;

/** WCAG relative luminance of an OKLCH colour, clipped to sRGB. */
export function luminance(l: number, c: number, h: number): number {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (channel: number) => Math.min(1, Math.max(0, channel));
  return (
    0.2126 * clip(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S) +
    0.7152 * clip(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S) +
    0.0722 * clip(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S)
  );
}

/**
 * The lightness of a fill, of a label readable on it, and of the grey its
 * hover state moves towards, away from the label. Mid-tones that suit neither
 * label are darkened until white reaches 4.5:1.
 */
export function labelled(l: number, c: number, h: number) {
  for (let light = l; ; light -= 0.005) {
    const fill = luminance(light, c, h) + 0.05;
    const onLight = (LIGHT.luminance + 0.05) / fill;
    const onDark = fill / (DARK.luminance + 0.05);
    if (onLight >= TARGET) return { l: light, ink: LIGHT.l, hover: 0 };
    if (onDark >= TARGET) return { l: light, ink: DARK.l, hover: 1 };
  }
}
