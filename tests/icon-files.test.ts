import { expect, test } from 'bun:test';
import { iconFile, useIconFiles } from '../scripts/icon-files.ts';
import { compiledSource } from './support/compiled-source.ts';

test('every icon is imported from a file of its own', () => {
  const { code, icons } = useIconFiles(
    "import { Table2, Star as Rating } from 'lucide-react';"
  );
  expect(code).toBe(
    [
      "import Table2 from './icons/table-2.js';",
      "import Rating from './icons/star.js';",
    ].join('\n')
  );
  expect([...icons]).toEqual(['table-2', 'star']);
});

test('an icon file keeps its license and needs only the public entry', () => {
  const file = iconFile('star');
  expect(file).toContain('@license lucide-react');
  expect(file).not.toContain('sourceMappingURL');
  expect(
    [...file.matchAll(/from ['"]([^'"]+)['"]/g)].map(([, from]) => from)
  ).toEqual(['lucide-react']);
});

test('no icon we use comes through the index', () => {
  const left = compiledSource().filter(([, code]) =>
    /from ['"]lucide-react['"]/.test(useIconFiles(code).code)
  );
  expect(left.map(([file]) => file)).toEqual([]);
});
