import { numberOf } from './number-of.ts';

/** No Lexical import: the reader uses this on servers. */
export interface EditorFile {
  src: string;
  /** Shown on the card and used for the download. */
  name: string;
  /** Bytes. */
  size?: number;
}

export interface EditorVideo {
  src: string;
  name: string;
  /** Natural size in pixels. The page keeps this space while the file loads. */
  width?: number;
  height?: number;
  /** Width in the document, in percent of the text column. */
  displayWidth?: number;
}

/**
 * Stores a file and returns the address to keep in the document: one that starts
 * with `https://`, or with `/` for a file on your own site. Report progress from
 * 0 to 1 when the transport knows it. Reject to show an error: the text of
 * an `UploadError` is shown to the writer, any other error stays private.
 */
export type FileUploader = (
  file: File,
  signal: AbortSignal,
  onProgress: (fraction: number) => void
) => Promise<string>;

/** An upload error whose message is written for the person who added the file. */
export class UploadError extends Error {
  override name = 'UploadError';
}

const videoData =
  /^data:video\/(?:mp4|webm|ogg|quicktime);base64,[a-z0-9+/]+=*$/i;
/** Browsers never open this type as a page, so a link to it only downloads. */
const fileData = /^data:application\/octet-stream;base64,[a-z0-9+/]+=*$/i;

function webOrRootUrl(value: unknown, data: RegExp): string {
  if (typeof value !== 'string') return '';
  const src = value.trim();
  if (data.test(src)) return src;
  if (/[\\\r\n\t]/.test(src)) return '';
  if (/^\/(?!\/)/.test(src)) return src;
  if (!/^https?:\/\//i.test(src)) return '';
  try {
    const url = new URL(src);
    return url.username || url.password ? '' : src;
  } catch {
    return '';
  }
}

/** The address when it may be stored and opened, otherwise an empty string. */
export const fileSource = (value: unknown) => webOrRootUrl(value, fileData);
export const videoSource = (value: unknown) => webOrRootUrl(value, videoData);

/** These turn the direction of text, so `exe` could be shown as `pdf`. */
const turns = /[\u202A-\u202E\u2066-\u2069]/g;

export function fileName(value: unknown): string {
  return typeof value === 'string'
    ? value.replace(turns, '').replace(/\s+/g, ' ').trim().slice(0, 255)
    : '';
}

export function fileBytes(value: unknown): number | undefined {
  const bytes = typeof value === 'string' && value ? Number(value) : value;
  return typeof bytes === 'number' && Number.isSafeInteger(bytes) && bytes >= 0
    ? bytes
    : undefined;
}

export const videoWidths = [25, 50, 75, 100] as const;

/** Percent of the column. Full width is the default and is not stored. */
export function videoDisplayWidth(value: unknown): number | undefined {
  const width = Math.round(numberOf(value));
  return width >= 10 && width < 100 ? width : undefined;
}

const units = ['B', 'KB', 'MB', 'GB', 'TB'];

/** 1536 → `1.5 KB`. */
export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = value < 10 && unit > 0 ? value.toFixed(1) : value.toFixed(0);
  return `${rounded.replace(/\.0$/, '')} ${units[unit]}`;
}
