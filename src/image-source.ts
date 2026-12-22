export interface EditorImage {
  src: string;
  altText: string;
  /** Natural size in pixels. The page keeps this space while the file loads. */
  width?: number;
  height?: number;
}

/** Both sides or neither: one side alone cannot reserve space. */
export function imageSize(
  width: unknown,
  height: unknown
): { width: number; height: number } | undefined {
  const w = Math.round(Number(width));
  const h = Math.round(Number(height));
  return w > 0 && h > 0 && w <= 32767 && h <= 32767
    ? { width: w, height: h }
    : undefined;
}

/** The host decides where to store a file and returns the URL to persist. */
export type ImageUploader = (
  file: File,
  signal: AbortSignal
) => Promise<string>;

/** Apply the same policy to dialog input, uploads, HTML, Markdown and JSON. */
export function imageSource(value: string): string | null {
  if (typeof value !== 'string') return null;
  const src = value.trim();
  if (
    /^data:image\/(?:png|gif|jpeg|webp|avif);base64,[a-z0-9+/]+=*$/i.test(src)
  )
    return src;
  if (/[\\\r\n\t]/.test(src)) return null;
  if (/^\/(?!\/)/.test(src)) return src;
  if (!/^https?:\/\//i.test(src)) return null;
  try {
    const url = new URL(src);
    return url.username || url.password ? null : src;
  } catch {
    return null;
  }
}
