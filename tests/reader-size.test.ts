import { expect, test } from 'bun:test';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Footnotes add their notes, links and look to the reader; keep the room small.
const limit = 27 * 1024;
const local = /(?:from|import)\s*"\.\/([^"]+\.js)"/g;

/** Everything a page downloads for `heroui-editor/reader` before it renders. */
async function entrySize() {
  const built = await Bun.build({
    entrypoints: [join(import.meta.dir, '../src/reader.tsx')],
    outdir: await mkdtemp(join(tmpdir(), 'reader-size-')),
    minify: true,
    splitting: true,
    target: 'browser',
    external: ['react', 'react-dom', 'react/jsx-runtime'],
  });
  const files = new Map(
    built.outputs.map((file) => [file.path.split('/').at(-1) ?? '', file])
  );
  const entry = built.outputs.find((file) => file.kind === 'entry-point');
  const queue = [entry?.path.split('/').at(-1) ?? ''];
  const loaded = new Map<string, string>();
  for (const name of queue) {
    const file = files.get(name);
    if (!file || loaded.has(name)) continue;
    const source = await file.text();
    loaded.set(name, source);
    for (const [, dependency] of source.matchAll(local)) queue.push(dependency);
  }
  const source = [...loaded.values()];
  return {
    source: source.join('\n'),
    gzip: source.reduce((sum, file) => sum + gzipSync(file).length, 0),
  };
}

test('the reader stays under 27 KB and brings no editor', async () => {
  const { gzip, source } = await entrySize();
  expect(gzip).toBeGreaterThan(5 * 1024);
  expect(gzip).toBeLessThan(limit);
  for (const heavy of ['LexicalEditor', 'katex-mathml', 'Prism.languages'])
    expect(source).not.toContain(heavy);
});
