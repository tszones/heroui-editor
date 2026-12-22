/**
 * Converts host theme tokens into color values Mermaid can parse.
 *
 * Mermaid accepts hex, rgb, rgba, hsl and hsla colors. Theme tokens arrive as
 * lab, oklch, color-mix or var expressions, so the browser resolves them to sRGB
 * before they reach Mermaid's parser.
 */
const mermaidColorFormat =
  /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|rgba|hsl|hsla)\([^)]*\))$/i;

export function isMermaidColor(value: string): boolean {
  return mermaidColorFormat.test(value.trim());
}

function hexChannel(value: number): string {
  return Math.round(value).toString(16).padStart(2, '0');
}

export function resolveMermaidColor(
  value: string,
  host: HTMLElement
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (isMermaidColor(trimmed)) return trimmed;
  const doc = host.ownerDocument;
  const view = doc.defaultView;
  if (!view?.CSS?.supports?.('color', trimmed)) return null;
  const canvas = doc.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = trimmed;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
  if (alpha === 0) return null;
  const rgb = `${hexChannel(red)}${hexChannel(green)}${hexChannel(blue)}`;
  const result = alpha === 255 ? `#${rgb}` : `#${rgb}${hexChannel(alpha)}`;
  return isMermaidColor(result) ? result : null;
}

/** Resolves the host surface token to a real color, or null for Mermaid's palette. */
export function surfaceColor(host: HTMLElement): string | null {
  const view = host.ownerDocument.defaultView;
  if (!view) return null;
  const token = view
    .getComputedStyle(host)
    .getPropertyValue('--surface-secondary');
  return resolveMermaidColor(token, host);
}
