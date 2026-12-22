import type { Page } from 'playwright';
import type { Context } from './helpers.ts';
import { check } from './helpers.ts';

function contrastRatio(foreground: string, background: string): number | null {
  const parse = (color: string) => {
    const match = color.match(/rgba?\(([^)]+)\)/i);
    if (!match?.[1]) return null;
    const parts = match[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(Number);
    if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null;
    const alpha = parts.length > 3 && parts[3] <= 1 ? parts[3] : 1;
    return [0, 1, 2].map(
      (index) => (parts[index] ?? 0) * alpha + 255 * (1 - alpha)
    );
  };
  const luminance = (rgb: number[]) => {
    const channels = rgb.map((value) => {
      const channel = value / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return (
      0.2126 * (channels[0] ?? 0) +
      0.7152 * (channels[1] ?? 0) +
      0.0722 * (channels[2] ?? 0)
    );
  };
  const fg = parse(foreground);
  const bg = parse(background);
  if (!fg || !bg) return null;
  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

export async function assertStatic404Primary(
  page: Page,
  ctx: Context,
  label: string,
  text: string
) {
  const primary = await page.evaluate(() => {
    const link = [...document.querySelectorAll('a.primary')].find(
      (node) => !node.closest('[hidden]')
    );
    if (!(link instanceof HTMLElement)) return null;
    const style = getComputedStyle(link);
    const box = link.getBoundingClientRect();
    return {
      text: link.textContent?.trim() ?? '',
      color: style.color,
      background: style.backgroundColor,
      width: box.width,
      height: box.height,
    };
  });
  const ratio =
    primary === null ? null : contrastRatio(primary.color, primary.background);
  check(
    ctx,
    `static 404 ${label} primary is readable`,
    primary !== null &&
      primary.text === text &&
      primary.width > 24 &&
      primary.height > 24 &&
      ratio !== null &&
      ratio >= 4.5,
    primary
      ? `${primary.text} ${primary.color} on ${primary.background} (${ratio})`
      : 'missing'
  );
}
