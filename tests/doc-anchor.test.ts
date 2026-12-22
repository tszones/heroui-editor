import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  anchorId,
  type DocScrollTarget,
  resolveDocScroll,
} from '../site/lib/doc-anchor.ts';

const root = join(import.meta.dir, '..');

/**
 * Mirrors rehype-slug / github-slugger for the site's plain-text headings:
 * lowercase, drop punctuation, and turn spaces into hyphens. The duplicate
 * suffix (`-1`, `-2`, ...) matches github-slugger's unique-slug behavior.
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/ /g, '-');
}

function headingSlugs(slug: string): Set<string> {
  const source = readFileSync(join(root, 'site/docs', slug + '.mdx'), 'utf8');
  const slugs = new Set<string>();
  const occurrences = new Map<string, number>();
  for (const line of source.split('\n')) {
    const match = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (!match) continue;
    // `rehype-heading-ids` puts an explicit id in place of the slug.
    const explicit = match[1].match(/\\?\{#([\w-]+)\}$/);
    if (explicit) {
      slugs.add(explicit[1]);
      continue;
    }
    const base = slugify(match[1]);
    const count = occurrences.get(base) ?? 0;
    occurrences.set(base, count + 1);
    slugs.add(count === 0 ? base : `${base}-${count}`);
  }
  return slugs;
}

function crossPageAnchors(): Array<{ slug: string; id: string }> {
  const anchors: Array<{ slug: string; id: string }> = [];
  for (const name of readdirSync(join(root, 'site/docs'))) {
    if (!name.endsWith('.mdx')) continue;
    const source = readFileSync(join(root, 'site/docs', name), 'utf8');
    for (const [, slug, id] of source.matchAll(
      /\]\(\/docs\/([a-z0-9-]+)#([a-z0-9-]+)\)/g
    ))
      anchors.push({ slug, id });
  }
  return anchors;
}

describe('anchorId', () => {
  test('parses a fragment without the leading #', () => {
    expect(anchorId('#tables')).toBe('tables');
    expect(anchorId('#media-previews')).toBe('media-previews');
    expect(anchorId('#writing-tools')).toBe('writing-tools');
  });

  test('rejects a bare or missing fragment', () => {
    expect(anchorId('')).toBeNull();
    expect(anchorId('#')).toBeNull();
    expect(anchorId('tables')).toBeNull();
  });

  test('decodes percent-encoded fragments', () => {
    expect(anchorId('#what%20ships%20today')).toBe('what ships today');
  });

  test('treats malformed percent escapes as an absent fragment', () => {
    expect(anchorId('#%E0%A4%A')).toBeNull();
  });
});

describe('resolveDocScroll', () => {
  const headings = ['tables', 'images', 'media-previews'];
  const find = (present: string[]) => (id: string) => present.includes(id);

  test('scrolls to a fragment that names a heading', () => {
    expect(resolveDocScroll('#tables', find(headings))).toEqual({
      kind: 'anchor',
      id: 'tables',
    });
  });

  test('scrolls to the top for a missing, malformed or empty fragment', () => {
    const targets: Array<[string, DocScrollTarget]> = [
      ['', { kind: 'top' }],
      ['#', { kind: 'top' }],
      ['#missing', { kind: 'top' }],
      ['#Writing-tools', { kind: 'top' }],
      ['#%E0%A4%A', { kind: 'top' }],
    ];
    for (const [hash, expected] of targets)
      expect(resolveDocScroll(hash, find(headings))).toEqual(expected);
  });

  test('resolves a percent-encoded fragment against a rendered heading', () => {
    expect(resolveDocScroll('#media%2Dpreviews', find(headings))).toEqual({
      kind: 'anchor',
      id: 'media-previews',
    });
  });
});

describe('docs cross-page anchors', () => {
  test('every cross-page fragment resolves to a heading on its target page', () => {
    const anchors = crossPageAnchors();
    // The four anchors from the visitor report must stay wired.
    expect(anchors.map(({ slug, id }) => `${slug}#${id}`)).toEqual(
      expect.arrayContaining([
        'blocks#tables',
        'blocks#images',
        'editor#writing-tools',
        'blocks#media-previews',
      ])
    );
    for (const { slug, id } of anchors) {
      expect(
        headingSlugs(slug).has(id),
        `/docs/${slug}#${id} should name a heading on ${slug}`
      ).toBe(true);
    }
  });
});
