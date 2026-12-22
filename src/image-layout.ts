import { normalizeUrl } from './url-policy.ts';

export const imageAligns = ['start', 'center', 'end'] as const;
/** Same words as paragraph alignment, so right-to-left text mirrors both. */
export type ImageAlign = (typeof imageAligns)[number];

/** Percent of the text width, or a size that goes past the text column. */
export type ImageWidth = number | 'wide' | 'full';

export interface ImageLayout {
  /** Nothing means the size of the file, up to the text width. */
  displayWidth?: ImageWidth;
  align?: ImageAlign;
  link?: string;
}

export const smallestImageWidth = 5;

/** One decimal is finer than a pixel on any text column. */
export const roundPercent = (value: number) => Math.round(value * 10) / 10;

export function readImageWidth(value: unknown): ImageWidth | undefined {
  if (value === 'wide' || value === 'full') return value;
  const text = typeof value === 'string' ? value.trim() : value;
  if (text === '' || (typeof text !== 'string' && typeof text !== 'number'))
    return undefined;
  const percent = Number(text);
  if (!Number.isFinite(percent) || percent <= 0) return undefined;
  return roundPercent(Math.min(100, Math.max(smallestImageWidth, percent)));
}

export function readImageAlign(value: unknown): ImageAlign | undefined {
  return imageAligns.find((align) => align === value);
}

/** Unknown values and unsafe links are dropped, never guessed. */
export function readImageLayout(source: {
  displayWidth?: unknown;
  align?: unknown;
  link?: unknown;
}): ImageLayout {
  const displayWidth = readImageWidth(source.displayWidth);
  const align = readImageAlign(source.align);
  const link =
    typeof source.link === 'string' ? normalizeUrl(source.link) : null;
  return {
    ...(displayWidth !== undefined && { displayWidth }),
    ...(align && { align }),
    ...(link && { link }),
  };
}

export const hasImageLayout = (layout: ImageLayout): boolean =>
  layout.displayWidth !== undefined ||
  layout.align !== undefined ||
  layout.link !== undefined;

/** Percent an image occupies; past the text column counts as all of it. */
export const imagePercent = (width: ImageWidth | undefined): number =>
  typeof width === 'number' ? width : 100;

export interface ImageFigure {
  attributes: Record<
    'data-image-width' | 'data-image-align',
    string | undefined
  >;
  style: Record<'--image-width' | '--image-natural', string | undefined>;
}

/** What `imageClasses` reads. The editor and the reader write the same. */
export function imageFigure({
  displayWidth,
  align,
  width,
}: ImageLayout & { width?: number }): ImageFigure {
  return {
    attributes: {
      'data-image-width':
        displayWidth === undefined ? undefined : String(displayWidth),
      'data-image-align': align,
    },
    style: {
      '--image-width':
        displayWidth === undefined
          ? undefined
          : `${imagePercent(displayWidth)}%`,
      '--image-natural': width ? `${width}px` : undefined,
    },
  };
}
