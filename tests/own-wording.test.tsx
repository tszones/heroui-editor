import { expect, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Glob } from 'bun';
import { renderToStaticMarkup } from 'react-dom/server';
import { SuggestInput } from '../src/suggest-input.tsx';

const nothing = () => {};

test('proposing other words does not report an old name the host never wrote', () => {
  const hints = spyOn(console, 'warn').mockImplementation(nothing);
  const html = renderToStaticMarkup(
    <SuggestInput initialText="nine" onSubmit={nothing} onCancel={nothing} />
  );
  expect(html).toContain('aria-label="Suggested text"');
  expect(hints).not.toHaveBeenCalled();
  hints.mockRestore();
});

test.each([
  'src',
  'site',
])('%s reads the wording under the current names', (name) => {
  const folder = fileURLToPath(new URL(`../${name}/`, import.meta.url));
  const old = /\{[^{}]*\b(?:diff|floatingToolbar)\b[^{}]*\}/;
  const readsOld = [
    new RegExp(`${old.source}\\s*=\\s*useEditorMessages\\(\\)`),
    // `name: ({ link }) => …` of the parts that load on demand.
    new RegExp(`\\bname: \\(${old.source}`),
    /\b(?:messages|useEditorMessages\(\))\??\.(?:diff|floatingToolbar)\b/,
  ];
  const found = [...new Glob('**/*.{ts,tsx}').scanSync(folder)].filter(
    (path) =>
      !/(?:^|[\\/])deprecated-/.test(path) &&
      readsOld.some((read) => read.test(readFileSync(folder + path, 'utf8')))
  );
  expect(found).toEqual([]);
});
