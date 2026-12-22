import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { moved, shipped } from '../site/components/landing/format-source.ts';
import { highlightCode } from '../site/lib/highlight.ts';
import {
  landingFormats,
  landingSnippets,
  shippedFormats,
} from '../site/lib/landing-code.ts';

const { code, lang } = landingSnippets.formats;

describe('landing code snippets', () => {
  test('build-time highlighting emits light and dark token styles', async () => {
    const highlighted = await highlightCode(code, lang);
    const tokens = highlighted.lines.flatMap((line) => line.tokens);
    expect(highlighted.code).toBe(code);
    expect(tokens.length).toBeGreaterThan(10);
    expect(tokens.some((token) => token.light && token.dark)).toBe(true);
  });

  test('the section addresses the comment, the array and its entries by line', () => {
    const lines = code.split('\n');
    expect(lines).toHaveLength(landingFormats.length + 3);
    expect(lines[0]).toStartWith('//');
    expect(lines[1]).toBe('const formats = [');
    landingFormats.forEach((entry, index) => {
      expect(lines[index + 2]?.trim()).toBe(entry.code);
    });
    expect(lines.at(-1)).toBe('] as const;');
  });

  test('the array starts as the registry ships it', () => {
    const source = readFileSync(
      new URL('../site/registry/format-toolbar.tsx', import.meta.url),
      'utf8'
    );
    const lines = code.split('\n');
    const asShipped = [...lines.slice(0, shippedFormats + 2), '] as const;'];
    expect(source).toContain(asShipped.join('\n'));
  });
});

describe('landing toolbar order', () => {
  const order = (step: number, format: 'bold' | 'code') =>
    moved(shipped, format, step).map((entry) => entry.format);

  test('a line moves by one step and stops at the ends', () => {
    expect(order(1, 'bold').slice(0, 2)).toEqual(['italic', 'bold']);
    expect(order(-1, 'bold')).toEqual(shipped.map((entry) => entry.format));
    expect(order(9, 'bold').at(-1)).toBe('bold');
  });

  test('moving keeps every line and the original array', () => {
    const before = shipped.map((entry) => entry.format);
    expect([...order(-3, 'code')].sort()).toEqual([...before].sort());
    expect(shipped.map((entry) => entry.format)).toEqual(before);
  });
});
