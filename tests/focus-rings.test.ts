import { expect, test } from 'bun:test';
import { Glob } from 'bun';

const root = `${import.meta.dir}/../`;

test('a class that removes the outline does not also remove the focus ring', async () => {
  const lost: string[] = [];
  for (const file of new Glob('{src,site}/**/*.{ts,tsx}').scanSync(root)) {
    const lines = (await Bun.file(root + file).text()).split('\n');
    lines.forEach((line, index) => {
      // `outline-none` sets the style for every state. A width alone does not
      // bring it back, so it takes `outline-solid` too.
      const isRemoved = /(?<![\w:-])outline-none\b/.test(line);
      const isDrawn = /(?<![\w-])focus-visible:outline-\d/.test(line);
      const isSolid = /focus-visible:outline-solid\b/.test(line);
      if (isRemoved && isDrawn && !isSolid) lost.push(`${file}:${index + 1}`);
    });
  }
  expect(lost).toEqual([]);
});
