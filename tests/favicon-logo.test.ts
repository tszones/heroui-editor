import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const site = join(root, 'site');
const read = (path: string) => readFileSync(path, 'utf8');

function links(html: string): string[] {
  return Array.from(html.matchAll(/<link\b[^>]*>/g), (match) => match[0]);
}

function attr(tag: string, name: string): string | undefined {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}

function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe('favicon and header logo share /icon.png', () => {
  const pages = [
    ['index', read(join(site, 'index.html'))],
    ['404', read(join(site, 'public/404.html'))],
  ] as const;

  for (const [name, html] of pages) {
    test(`${name} declares /icon.png as its only favicon`, () => {
      const tags = links(html);
      const icons = tags.filter((tag) => attr(tag, 'rel') === 'icon');
      expect(icons).toHaveLength(1);
      expect(attr(icons[0] ?? '', 'href')).toBe('/icon.png');
      expect(attr(icons[0] ?? '', 'type')).toBe('image/png');
      expect(attr(icons[0] ?? '', 'sizes')).toBe('256x256');
      expect(html).not.toContain('href="/favicon.ico"');

      const touch = tags.filter(
        (tag) => attr(tag, 'rel') === 'apple-touch-icon'
      );
      expect(touch).toHaveLength(1);
      expect(attr(touch[0] ?? '', 'href')).toBe('/apple-touch-icon.png');
    });
  }

  test('SiteBrand uses the same source and the public assets match', () => {
    const brand = read(join(site, 'components/site-brand.tsx'));
    expect(brand).toContain('src="/icon.png"');

    const publicDir = join(site, 'public');
    expect(pngSize(join(publicDir, 'icon.png'))).toEqual({
      width: 256,
      height: 256,
    });
    expect(pngSize(join(publicDir, 'apple-touch-icon.png'))).toEqual({
      width: 180,
      height: 180,
    });

    const ico = readFileSync(join(publicDir, 'favicon.ico'));
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    expect(count).toBe(5);
    const sizes = Array.from({ length: count }, (_, index) => {
      const offset = 6 + index * 16;
      return ico.readUInt8(offset) || 256;
    });
    expect(sizes.sort((a, b) => a - b)).toEqual([16, 32, 48, 64, 128]);
  });
});
