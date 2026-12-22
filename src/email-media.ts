import { parseEmbed } from './embed-url.ts';
import { fileName, fileSource, videoSource } from './file-source.ts';
import { readImageLayout } from './image-layout.ts';
import { type ReaderNode, stringOf } from './reader-json.ts';
import { captionParagraph, nodeText } from './reader-text-content.ts';

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};
export const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (char) => escapes[char]);

// The widest a mail gets in Outlook, which reads `width` and no `max-width`.
const widest = 600;
const paragraph = 'margin:0 0 12px';

/** A mail cannot show or open what only exists in the sender's browser. */
const sendable = (src: string | null | undefined) =>
  src && /^(https?:|cid:)/i.test(src) ? src : null;

const layoutOf = ({ displayWidth, link }: ReaderNode) =>
  readImageLayout({ displayWidth, link });

const captionText = (node: ReaderNode) => {
  const caption = captionParagraph(node);
  return caption ? nodeText(caption).trim() : '';
};

function imageWidth(node: ReaderNode): number | null {
  const { displayWidth } = layoutOf(node);
  if (typeof displayWidth === 'number')
    return Math.round((widest * displayWidth) / 100);
  const width = Number(node.width);
  return width > 0 ? Math.min(widest, Math.round(width)) : null;
}

export function imageHtml(node: ReaderNode): string {
  const src = sendable(stringOf(node.src));
  const caption = escapeHtml(captionText(node));
  if (!src) return caption && `<p style="${paragraph}">${caption}</p>`;
  const width = imageWidth(node);
  const size = width ? ` width="${width}"` : '';
  const alt = escapeHtml(stringOf(node.altText));
  const image = `<img src="${escapeHtml(src)}" alt="${alt}"${size} style="display:block;max-width:100%;height:auto;border:0">`;
  const { link } = layoutOf(node);
  const picture = link ? `<a href="${escapeHtml(link)}">${image}</a>` : image;
  const below = caption
    ? `<div style="margin:6px 0 0;font-size:13px">${caption}</div>`
    : '';
  return `<div style="${paragraph}">${picture}${below}</div>`;
}

/** Name and address of what a mail can only link to. */
function linkOf(node: ReaderNode): { name: string; url: string } | null {
  const found =
    node.type === 'media-embed'
      ? parseEmbed(stringOf(node.url)) && stringOf(node.url)
      : node.type === 'video'
        ? videoSource(node.src)
        : fileSource(node.src);
  const url = sendable(found);
  return url ? { name: fileName(node.name) || url, url } : null;
}

/** Players and downloads do not work in a mail, so they become links. */
export function linkedHtml(node: ReaderNode): string {
  const link = linkOf(node);
  return link
    ? `<p style="${paragraph}"><a href="${escapeHtml(link.url)}">${escapeHtml(link.name)}</a></p>`
    : '';
}

export function linkedText(node: ReaderNode): string {
  const link = linkOf(node);
  if (!link) return '';
  return link.name === link.url ? link.url : `${link.name} (${link.url})`;
}

export const imageText = (node: ReaderNode): string =>
  [stringOf(node.altText), captionText(node)].filter(Boolean).join('\n');
