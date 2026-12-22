import { escapeHtml, safeImageUrl, safeLinkUrl } from './email-inline.ts';

/** Text width of the 600 px card, without its padding. */
const COLUMN = 544;
const CELL_STYLE = 'padding:0 0 16px;font-size:16px;line-height:1.6;';
const CAPTION_STYLE =
  'margin-top:8px;font-size:14px;line-height:1.5;color:dimgray;';

export type EmailImage = {
  src: string;
  alt: string;
  link: string | null;
  /** Pixels in the card. Nothing means the size of the file. */
  width: number | null;
  align: 'left' | 'center' | 'right';
  caption: string;
};

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  nbsp: ' ',
  '#39': "'",
  '#10': ' ',
};
const decode = (value: string) =>
  value.replace(/&(#?\w+);/g, (match, name) => ENTITIES[name] ?? match);

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return match ? decode(match[1]) : null;
}

/** Percent of the column. A bare file is only limited by the column. */
function widthOf(figure: string, img: string): number | null {
  const natural = Number(attribute(img, 'width')) || null;
  const saved = attribute(figure, 'data-image-width');
  if (saved === 'wide' || saved === 'full') return COLUMN;
  const percent = Number.parseFloat(saved ?? '');
  if (percent > 0) return Math.round((COLUMN * Math.min(percent, 100)) / 100);
  return natural && Math.min(natural, COLUMN);
}

const aligns = { center: 'center', end: 'right' } as const;

/** Reads the line `exportMarkdown(editor, { images: 'html' })` writes. */
export function readEmailImage(line: string): EmailImage | null {
  const parts =
    /^\s*(<figure\b[^>]*>)(<a\b[^>]*>)?(<img\b[^>]*>)(?:<\/a>)?(?:<figcaption\b[^>]*>(.*)<\/figcaption>)?<\/figure>\s*$/.exec(
      line
    );
  if (!parts) return null;
  const [, figure, anchor, img, caption = ''] = parts;
  const align = attribute(figure, 'data-image-align');
  return {
    src: attribute(img, 'src') ?? '',
    alt: attribute(img, 'alt') ?? '',
    link: anchor ? safeLinkUrl(attribute(anchor, 'href') ?? '') : null,
    width: widthOf(figure, img),
    align: align === 'center' || align === 'end' ? aligns[align] : 'left',
    caption: decode(
      caption.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]*>/g, '')
    ).trim(),
  };
}

/**
 * Outlook ignores CSS widths, so the size is also an attribute, in pixels.
 * Pixels keep a quarter-width image readable on a phone as well.
 */
export function renderEmailImage(image: EmailImage): string {
  const src = safeImageUrl(image.src);
  const caption = escapeHtml(image.caption);
  if (!src) return caption || escapeHtml(image.alt);
  const { width, align } = image;
  const size = width ? ` width="${width}"` : '';
  const style = `${width ? `width:${width}px;` : ''}max-width:100%;height:auto;border:0;border-radius:6px;`;
  const picture = `<img src="${escapeHtml(src)}" alt="${escapeHtml(image.alt)}"${size} style="${style}">`;
  const linked = image.link
    ? `<a href="${escapeHtml(image.link)}">${picture}</a>`
    : picture;
  const below = caption ? `<div style="${CAPTION_STYLE}">${caption}</div>` : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="${align}" style="${CELL_STYLE}">${linked}${below}</td></tr></table>`;
}

export function emailImageText({ alt, caption, link }: EmailImage): string {
  const text = [alt, caption].filter(Boolean).join('\n');
  return link ? `${text ? `${text} ` : ''}(${link})` : text;
}
