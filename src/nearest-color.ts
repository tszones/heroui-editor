export type ThemeColorName = 'warning' | 'success' | 'accent' | 'danger';

export type Channels = readonly [red: number, green: number, blue: number];

/** The theme color closest to a literal one, or null for black, gray and white. */
export function nearestThemeColor(color: Channels): ThemeColorName | null {
  const [red, green, blue] = color;
  const high = Math.max(...color);
  const range = high - Math.min(...color);
  if (range < 24 || range / high < 0.12) return null;
  let hue = 0;
  if (high === red) hue = ((green - blue) / range + 6) % 6;
  else if (high === green) hue = (blue - red) / range + 2;
  else hue = (red - green) / range + 4;
  hue *= 60;
  if (hue < 20 || hue >= 330) return 'danger';
  if (hue < 70) return 'warning';
  return hue < 170 ? 'success' : 'accent';
}

/** The same for a fill behind text, which is mostly white with a little color. */
export function nearestTint([red, green, blue]: Channels) {
  const low = Math.min(red, green, blue);
  if (Math.max(red, green, blue) - low < 10) return null;
  const deepen = (value: number) => 255 - ((255 - value) * 255) / (255 - low);
  return nearestThemeColor([deepen(red), deepen(green), deepen(blue)]);
}
