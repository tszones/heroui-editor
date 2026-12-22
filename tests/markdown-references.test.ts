import { expect, test } from 'bun:test';
import { inlineReferences } from '../src/markdown-references.ts';
import { createConverter } from './support/headless-editor.ts';

const save = createConverter().markdown;

test.each([
  ['[guide][doc]\n\n[doc]: https://a.com/x', '[guide](https://a.com/x)'],
  ['[Doc][]\n\n[doc]: <https://a.com/x y>', '[Doc](https://a.com/x%20y)'],
  ['See [doc].\n\n[doc]: https://a.com', 'See [doc](https://a.com).'],
  [
    '[**bold** guide][ The  Doc ]\n\n[the doc]: https://a.com "Read \'me\'"',
    '[**bold** guide](https://a.com "Read \'me\'")',
  ],
  [
    '![Hill][pic]\n\n[pic]: https://a.com/h.png',
    '![Hill](https://a.com/h.png)',
  ],
  // The first of two addresses counts.
  ['[a]\n\n[a]: https://1.com\n[a]: https://2.com', '[a](https://1.com)'],
])('a reference link keeps its address: %j', (source, saved) => {
  expect(save(source)).toBe(saved);
});

test('other brackets stay as they are', () => {
  const kept = [
    // Nothing to look up.
    '[guide][doc] and [1]',
    // Code shows its source.
    '```\n[doc]: https://a.com\n[doc]\n```',
    // An address line cannot stand inside a paragraph.
    'Text\n[doc]: https://a.com',
  ];
  for (const source of kept) expect(inlineReferences(source)).toBe(source);
  expect(inlineReferences('`[doc]` and \\[doc]\n\n[doc]: https://a.com')).toBe(
    '`[doc]` and \\[doc]\n'
  );
});

test('many unclosed marks do not slow it down', () => {
  const marks = Array.from({ length: 700 }, (_, n) => '`'.repeat(n + 1));
  const source = `${marks.join(' a ')}\n\n${'[a '.repeat(50_000)}\n\n[doc]: https://a.com`;
  const start = performance.now();
  inlineReferences(source);
  expect(performance.now() - start).toBeLessThan(2000);
});

test('a footnote keeps its note', () => {
  const source = 'See[^1] and[^note].\n\n[^1]: First.\n\n[^note]: Second.';
  expect(save(source)).toBe(source);
  expect(save(save(source))).toBe(source);
  // Any other label would still take the line away.
  expect(save('\\[1]: https://a.com')).not.toBe('[1]: https://a.com');
});
