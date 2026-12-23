import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const filesIn = (folder: string) =>
  readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })
    .filter(
      (file) => /\.(mdx?|tsx?)$/.test(file) && !file.includes('node_modules')
    )
    .map((file) => `${folder}/${file}`);

const shown = [
  'README.md',
  'scripts/core-readme.md',
  ...['site/docs', 'site/examples', 'site/api/examples', 'examples'].flatMap(
    filesIn
  ),
  ...['site/registry', 'skills'].flatMap(filesIn),
];

/**
 * Files that need Lexical itself. Write the reason beside each one. Nodes of
 * your own are no reason: `heroui-editor/runtime` has what they need.
 */
const allowed: Record<string, string> = {};

test('code people copy takes Lexical from heroui-editor/runtime', () => {
  // With another version of Lexical in the project, a direct import gets that
  // copy, and the editor rejects its nodes and commands.
  const direct = shown.filter(
    (file) =>
      !(file in allowed) &&
      /(?:from|import|import\() ?['"](?:lexical|@lexical\/[\w-]+)(?:\/[\w./-]+)?['"]/.test(
        readFileSync(join(root, file), 'utf8')
      )
  );
  expect(direct).toEqual([]);
});

test('the docs name no Lexical command without an import', () => {
  const commands = filesIn('site/docs').filter((file) => {
    const code = [
      ...readFileSync(join(root, file), 'utf8').matchAll(/```tsx?[\s\S]*?```/g),
    ];
    return code.some(
      ([block]) =>
        /dispatchCommand\(|\$setBlocksType\(/.test(block) &&
        !block.includes("from 'heroui-editor")
    );
  });
  expect(commands).toEqual([]);
});
