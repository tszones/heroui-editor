import { realpathSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freeBlocks } from './block-catalog.ts';
import { exampleCatalog } from './example-catalog.ts';

const publicFiles = new Set([
  ...exampleCatalog.map(({ id }) => id + '.tsx'),
  ...freeBlocks.map(({ id }) => id + '.tsx'),
  // Docs-only examples that don't have a gallery entry.
  'bare-composition.tsx',
  'custom-theme.tsx',
  'floating-toolbar-disabled.tsx',
  'open-word.tsx',
  'own-blocks.tsx',
  'own-commands.tsx',
  'slash-menu-disabled.tsx',
  'suggestion-menus.tsx',
]);

/** This plugin embeds verbatim TSX in public assets. Reject unlisted or linked files. */
export function publicExamplePath(file: string) {
  const path = resolve(file);
  const examples = realpathSync(
    fileURLToPath(new URL('../examples/', import.meta.url))
  );
  if (
    !publicFiles.has(basename(file)) ||
    dirname(path) !== examples ||
    realpathSync(path) !== path
  ) {
    throw new Error('Unregistered public editor example: ' + basename(file));
  }
  return path;
}

export const publicExampleIds = [...publicFiles].map((file) =>
  file.slice(0, -4)
);
