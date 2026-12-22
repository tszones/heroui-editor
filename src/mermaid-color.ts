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

/** What a diagram is drawn with, taken from the host theme. */
export interface DiagramColors {
  /** Behind the diagram and its edge labels. */
  background: string;
  surface: string;
  /** Boxes: a light tint of the accent, with a darker line around them. */
  node: string;
  border: string;
  text: string;
  line: string;
  slices: string[];
}

/** Theme tokens that change how a diagram looks. */
export const diagramTokens = [
  '--surface-secondary',
  '--surface',
  '--accent',
  '--foreground',
  '--muted',
] as const;

/** Accent shares for pie slices, which need more contrast than boxes do. */
const sliceShares = [70, 55, 42, 31, 22, 15, 9, 4];

/** Resolves the host theme to real colors, or null for Mermaid's own palette. */
export function diagramColors(host: HTMLElement): DiagramColors | null {
  const view = host.ownerDocument.defaultView;
  if (!view) return null;
  const style = view.getComputedStyle(host);
  const [background, surface, accent, text, muted] = diagramTokens.map((name) =>
    style.getPropertyValue(name).trim()
  );
  const tint = (share: number) =>
    `color-mix(in oklab, ${accent} ${share}%, ${surface})`;
  const values = [
    background,
    surface,
    tint(12),
    `color-mix(in oklab, ${text} 30%, ${tint(12)})`,
    text,
    muted,
    ...sliceShares.map(tint),
  ].map((value) => resolveMermaidColor(value, host));
  const known = values.filter((value) => value !== null);
  if (known.length < values.length) return null;
  const [back, front, node, border, label, line, ...slices] = known;
  return {
    background: back,
    surface: front,
    node,
    border,
    text: label,
    line,
    slices,
  };
}
