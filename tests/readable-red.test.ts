import { expect, test } from 'bun:test';
import { Glob } from 'bun';

const root = `${import.meta.dir}/../`;

test('error messages use the red that can be read', async () => {
  const weak: string[] = [];
  for (const file of new Glob('{src,site}/**/*.tsx').scanSync(root)) {
    const lines = (await Bun.file(root + file).text()).split('\n');
    lines.forEach((line, index) => {
      // `text-danger` is about 3.5:1 on white: enough for an icon, not for words.
      const isIcon = /\bsize-[\d.]+/.test(line);
      if (/\btext-danger(?![\w-])/.test(line) && !isIcon)
        weak.push(`${file}:${index + 1}`);
    });
  }
  expect(weak).toEqual([]);
});
