import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** On Windows the pathname is `/D:/folder/file`, which no program can open. */
test('files are found with fileURLToPath, not with a URL pathname', () => {
  const wrong = /import\.meta\.url\s*\)\s*\.pathname/;
  const root = join(import.meta.dir, '..');
  const files = ['tests', 'scripts', 'site'].flatMap((folder) =>
    readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.(?:ts|tsx|mjs)$/.test(file))
      .map((file) => join(folder, file))
  );
  expect(
    files.filter((file) => wrong.test(readFileSync(join(root, file), 'utf8')))
  ).toEqual([]);
});
