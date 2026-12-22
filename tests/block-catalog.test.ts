import { describe, expect, test } from 'bun:test';
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  blockCatalog,
  findBlock,
  freeBlocks,
  retiredBlocks,
} from '../site/lib/block-catalog.ts';
import { exampleCatalog } from '../site/lib/example-catalog.ts';
import { publicExamplePath } from '../site/lib/public-examples.ts';

const site = resolve(import.meta.dir, '../site');
const examples = join(site, 'examples');

describe('Blocks and pricing', () => {
  test('a free block opens by default and unknown deep links never fall back', () => {
    expect(findBlock()?.access).toBe('free');
    expect(findBlock('unknown')).toBeUndefined();
    expect(findBlock('__proto__')).toBeUndefined();
    for (const entry of blockCatalog) expect(findBlock(entry.id)).toBe(entry);
  });

  test('each free block and gallery example ships its own source', async () => {
    for (const { id } of [...freeBlocks, ...exampleCatalog]) {
      const file = join(examples, id + '.tsx');
      expect(publicExamplePath(file)).toBe(file);
    }
    for (const name of await readdir(examples)) {
      if (name.endsWith('.tsx')) {
        expect(publicExamplePath(join(examples, name))).toBe(
          join(examples, name)
        );
      }
    }
  });

  test('Retired demos and unknown files cannot be embedded as copyable TSX', () => {
    for (const { id } of retiredBlocks) {
      expect(() => publicExamplePath(join(examples, id + '.tsx'))).toThrow(
        'Unregistered'
      );
    }
    for (const file of [
      join(site, 'components/blocks/flashcard-preview.tsx'),
      join(site, 'private/basic-editor.tsx'),
      join(examples, 'unlisted.tsx'),
    ]) {
      expect(() => publicExamplePath(file)).toThrow('Unregistered');
    }
  });
});
