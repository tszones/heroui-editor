import type { ImageLayout } from './image-layout.ts';
import { numberOf } from './number-of.ts';

export interface EditorImage extends ImageLayout {
  src: string;
  altText: string;
  /** Natural size in pixels. The page keeps this space while the file loads. */
  width?: number;
  height?: number;
}

/** What `insertImage` takes. The caption is text of the document after that. */
export interface NewImage extends EditorImage {
  caption?: string;
}

/**
 * Saved while a file is still uploading: one transparent pixel, so a document
 * stored in between opens everywhere and contains no temporary address.
 */
export const pendingImageSource =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Both sides or neither: one side alone cannot reserve space. */
export function imageSize(
  width: unknown,
  height: unknown
): { width: number; height: number } | undefined {
  const w = Math.round(numberOf(width));
  const h = Math.round(numberOf(height));
  return w > 0 && h > 0 && w <= 32767 && h <= 32767
    ? { width: w, height: h }
    : undefined;
}

/**
 * Stores a file and returns the address to keep in the document: one that starts
 * with `https://`, or with `/` for a file on your own site. Call `onProgress`
 * with 0 to 1 when the transport knows how far it is.
 */
export type ImageUploader = (
  file: File,
  signal: AbortSignal,
  onProgress?: (fraction: number) => void
) => Promise<string>;

/** Shown in an empty field for an address. The same in every language. */
export const addressStart = 'https://';

/** Apply the same policy to dialog input, uploads, HTML, Markdown and JSON. */
export function imageSource(value: string): string | null {
  if (typeof value !== 'string') return null;
  const src = value.trim();
  if (
    /^data:image\/(?:png|gif|jpeg|webp|avif);base64,[a-z0-9+/]+=*$/i.test(src)
  )
    return src;
  if (/[\\\r\n\t]/.test(src)) return null;
  if (/^(?:\/(?!\/)|\.{1,2}\/)/.test(src)) return src;
  if (!/^https?:\/\//i.test(src)) return null;
  try {
    const url = new URL(src);
    return url.username || url.password ? null : src;
  } catch {
    return null;
  }
}
