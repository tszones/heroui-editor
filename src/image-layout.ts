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
  /** Stands beside the image before it. */
  row?: true;
  /** Percent of its row. Without it the pictures of a row are equally high. */
  rowShare?: number;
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
  row?: unknown;
  rowShare?: unknown;
}): ImageLayout {
  const displayWidth = readImageWidth(source.displayWidth);
  const align = readImageAlign(source.align);
  const link =
    typeof source.link === 'string' ? normalizeUrl(source.link) : null;
  const share = readImageWidth(source.rowShare);
  return {
    ...(displayWidth !== undefined && { displayWidth }),
    ...(align && { align }),
    ...(link && { link }),
    ...(source.row === true && { row: true }),
    ...(typeof share === 'number' && { rowShare: share }),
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
    'data-image-width' | 'data-image-align' | 'data-image-row',
    string | undefined
  >;
  style: Record<
    '--image-width' | '--image-natural' | '--row-share' | '--row-gaps',
    string | undefined
  >;
}

/**
 * What `imageClasses` reads. The editor and the reader write the same. In a row
 * the width comes from the row; the image keeps its own for when it leaves.
 */
export function imageFigure(
  { displayWidth, align, width }: ImageLayout & { width?: number },
  place?: { index: number; count: number; share: number }
): ImageFigure {
  const own = place ? undefined : displayWidth;
  return {
    attributes: {
      'data-image-width': own === undefined ? undefined : String(own),
      'data-image-align': place ? undefined : align,
      'data-image-row': place && (place.index === 0 ? 'first' : 'next'),
    },
    style: {
      '--image-width': place
        ? '100%'
        : own === undefined
          ? undefined
          : `${imagePercent(own)}%`,
      '--image-natural': width ? `${width}px` : undefined,
      '--row-share': place && rowShareStyle(place.share),
      '--row-gaps': place && String(place.count - 1),
    },
  };
}

/** Rounded down, so the shares of a row never add up to more than the row. */
export const rowShareStyle = (share: number): string =>
  String(Math.floor(share * 1e5) / 1e5);
