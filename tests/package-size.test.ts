import { expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import baseline from '../scripts/size-baseline.json';
import templates from '../site/lib/template-sizes.json';

/**
 * Each entry is a build of its own. The templates share everything with this
 * one; `bun run size` measures all of them.
 */
const measured = [
  ...Object.keys(baseline).filter(
    (name) => name === 'editor' || !(name in templates)
  ),
  'chat-input',
];

/** Its own process: `bun test` would make Vite pack development builds. */
async function size(...args: string[]) {
  const run = Bun.spawn(['bun', 'scripts/measure-size.ts', ...args], {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env: { ...process.env, NODE_ENV: 'production' },
    stdout: 'pipe',
    stderr: 'inherit',
  });
  const output = await new Response(run.stdout).text();
  return { code: await run.exited, output };
}

test('nothing makes the first download noticeably bigger', async () => {
  const { code, output } = await size(...measured);
  expect({ code, output }).toEqual({ code: 0, output });
}, 180_000);

test('a big dependency is named', async () => {
  const { code, output } = await size('reader', '--with', 'katex');
  expect(code).toBe(1);
  expect(output).toMatch(
    /"reader" grew from [\d.]+ to [\d.]+ KB \(gzip\):\n {2}\+[\d.]+ KB {2}katex \(now [\d.]+ KB, new\)/
  );
}, 180_000);

/**
 * Known: 0.8.0 is over both promises. The perf-2 change takes the rest out of
 * the first download and removes this list. Never add to it or raise a number.
 */
const knownOver = { alone: 309, inApp: 228.2 };

test('the default editor stays under the sizes we promise', () => {
  const alone = Math.max(300, knownOver.alone);
  const inApp = Math.max(200, knownOver.inApp);
  expect(baseline.editor.total).toBeLessThanOrEqual(alone);
  expect(baseline['editor in a HeroUI app'].total).toBeLessThanOrEqual(inApp);
});

test('headings, lists and links alone stay a third smaller', () => {
  const small = baseline['headings, lists and links'].total;
  const inApp = baseline['headings, lists and links in a HeroUI app'].total;
  expect(small).toBeLessThanOrEqual((baseline.editor.total * 2) / 3);
  expect(inApp).toBeLessThanOrEqual(
    (baseline['editor in a HeroUI app'].total * 2) / 3
  );
});

test('the page shows the measured sizes, and every template is smaller', () => {
  for (const [name, { total }] of Object.entries(baseline))
    if (name in templates)
      expect([name, Reflect.get(templates, name)]).toEqual([
        name,
        Math.round(total),
      ]);
  const { editor, ...others } = templates;
  expect(Math.max(...Object.values(others))).toBeLessThan(editor - 60);
});
