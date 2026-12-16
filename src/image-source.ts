export interface EditorImage {
  src: string;
  altText: string;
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
