import { parseEmbed } from '../embed-url.ts';
import { imageSource } from '../image-source.ts';
import { isWebUrl, normalizeUrl } from '../url-policy.ts';
import { element, paragraph, text } from './nodes.ts';
import type { JsonNode, MigrationContext } from './types.ts';

export interface LinkTarget {
  url: unknown;
  title?: unknown;
  target?: unknown;
  rel?: unknown;
}

const linkNode = (
  url: string,
  children: JsonNode[],
  { title, target, rel }: Partial<LinkTarget> = {}
): JsonNode => ({
  ...element('link', children),
  rel: typeof rel === 'string' ? rel : null,
  target: typeof target === 'string' ? target : null,
  title: typeof title === 'string' ? title : null,
  url,
});

function resolved(
  { options }: MigrationContext,
  url: string,
  kind: 'image' | 'link' | 'video'
) {
  return options.resolveUrl?.(url, kind) ?? url;
}

/** Wraps nodes in a link, or returns them alone when the address is unsafe. */
export function link(
  old: LinkTarget,
  children: JsonNode[],
  at: string,
  context: MigrationContext
): JsonNode[] {
  const address = old.url;
  const original = typeof address === 'string' ? address.trim() : '';
  const target = resolved(context, original, 'link').trim();
  const complete = /^(?:[a-z][a-z0-9+.-]*:|[/#])/i.test(target);
  const domain = /^[^\s/?#@]+\.[^\s/?#@]{2,}(?:[/?#]|$)/.test(target);
  const url = complete || domain ? normalizeUrl(target) : '';
  if (!url) {
    context.report.add('link removed', address, at);
    return children;
  }
  if (!complete) context.report.add('link changed', address, at);
  return [linkNode(url, children, old)];
}

export function image(
  address: unknown,
  altText: unknown,
  at: string,
  context: MigrationContext
): JsonNode | null {
  const original = typeof address === 'string' ? address : '';
  const src = imageSource(resolved(context, original, 'image'));
  if (!src) {
    context.report.add('image removed', address, at);
    return null;
  }
  return {
    type: 'image',
    version: 1,
    src,
    altText: typeof altText === 'string' ? altText : '',
  };
}

/** YouTube, X and Figma become players. Any other video becomes a link. */
export function video(
  address: unknown,
  at: string,
  context: MigrationContext
): JsonNode | null {
  const original = typeof address === 'string' ? address.trim() : '';
  const target = resolved(context, original, 'video').replace(
    /^\/\//,
    'https://'
  );
  const source = parseEmbed(target.replace(/^http:/i, 'https:'));
  if (source) {
    if (/[?&#](?:(?:t|start|time_continue)=[1-9]|list=)/.test(target))
      context.report.add('video changed', address, at);
    return { type: 'media-embed', version: 1, url: source.url };
  }
  const url = target;
  if (!isWebUrl(url)) {
    context.report.add('video removed', address, at);
    return null;
  }
  context.report.add('video changed', address, at);
  return paragraph([linkNode(url, text(url))]);
}

/** A sound or a file becomes a link with its name. */
export function file(
  name: string,
  address: unknown,
  label: unknown,
  at: string,
  context: MigrationContext,
  value: unknown = { address, label }
): JsonNode | null {
  const original = typeof address === 'string' ? address.trim() : '';
  const words = text(typeof label === 'string' && label ? label : original);
  const [found] = original ? link({ url: original }, words, at, context) : [];
  if (found?.type !== 'link') {
    context.report.add('embed removed', { [name]: value }, at);
    return words.length ? paragraph(words) : null;
  }
  context.report.add('embed changed', { [name]: value }, at);
  return paragraph([found]);
}

/**
 * A custom embed: the host's own answer first, then readable text or a link.
 * Text comes back as a string, so the caller can keep its formatting.
 */
export function customEmbed(
  name: string,
  value: unknown,
  at: string,
  { options, report }: MigrationContext,
  readable?: string
): string | JsonNode[] {
  const custom = options.convertEmbed?.(name, value);
  if (typeof custom === 'string') return custom;
  if (custom) return [custom as JsonNode];
  if (readable) {
    report.add('embed changed', { [name]: value }, at);
    return readable;
  }
  if (typeof value === 'string' && isWebUrl(value)) {
    report.add('embed changed', { [name]: value }, at);
    return [linkNode(value, text(value))];
  }
  report.add('embed removed', { [name]: value }, at);
  return [];
}
