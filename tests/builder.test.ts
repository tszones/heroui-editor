import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { SerializedEditorState } from 'lexical';
import { builderBlockIds } from '../site/lib/builder-blocks.ts';
import { editorSize } from '../site/lib/builder-size.ts';
import sizes from '../site/lib/builder-sizes.json';
import { builderStyleIds, withStyle } from '../site/lib/builder-styles.ts';
import {
  generatePlaygroundCode,
  type StyleNames,
} from '../site/lib/playground-code.ts';
import {
  decodeConfigParam,
  defaultPlaygroundConfig,
  encodeConfigParam,
  findPreset,
  normalizeConfig,
  type PlaygroundConfig,
  readConfigFromSearch,
  withKind,
} from '../site/lib/playground-config.ts';
import { chosenBlocksState } from '../site/lib/playground-fit.ts';
import { styleExport } from '../site/lib/style-usage.ts';

const root = join(import.meta.dir, '..');
const read = (file: string) => Bun.file(join(root, file)).text();

const styleNames: StyleNames = Object.fromEntries(
  await Promise.all(
    builderStyleIds.map(async (id) => [
      id,
      styleExport(await read(`site/registry/${id}.tsx`)),
    ])
  )
);

const document = withKind(defaultPlaygroundConfig, 'document');
const chat = withKind(defaultPlaygroundConfig, 'chat');
const everyBlock: PlaygroundConfig = { ...document, blocks: builderBlockIds };
const styled: PlaygroundConfig = {
  ...defaultPlaygroundConfig,
  comments: true,
  locale: 'zh-CN',
  styles: ['slash-menu-palette', 'toolbar-labeled', 'table-card-wall'],
};

test('a kind starts with its own blocks and keeps the ones somebody chose', () => {
  expect(document.blocks).toEqual(['headings', 'lists', 'links']);
  expect(chat.toolbar).toBe(false);
  expect(withKind(document, 'chat').blocks).toEqual(chat.blocks);
  const own = { ...document, blocks: ['tables'] as const };
  expect(withKind(own, 'chat').blocks).toEqual(['tables']);
  expect(findPreset('chat')?.config).toEqual(chat);
});

test('a link opens the same editor, and ignores what it does not know', () => {
  for (const config of [document, chat, everyBlock, styled])
    expect(decodeConfigParam(encodeConfigParam(config))).toEqual(config);
  expect(
    normalizeConfig({
      kind: 'spreadsheet',
      blocks: ['charts', 'tables', 7],
      styles: ['toolbar-from-2030', 'table-zebra', 'table-grid', null],
      somethingNew: { deep: true },
    })
  ).toEqual({
    ...defaultPlaygroundConfig,
    blocks: ['tables'],
    styles: ['table-grid'],
  });
  expect(normalizeConfig({ blocks: 'tables', styles: {} })).toEqual(
    defaultPlaygroundConfig
  );
  expect(readConfigFromSearch('?preset=document')).toEqual(document);
});

test('one style per group', () => {
  const zebra = withStyle([], 'tables', 'table-zebra');
  expect(withStyle(zebra, 'tables', 'table-grid')).toEqual(['table-grid']);
  expect(withStyle(zebra, 'tables', undefined)).toEqual([]);
});

test('the code names only what was chosen', () => {
  const code = generatePlaygroundCode(document);
  expect(code).toContain('const blocks = [headings, lists, links];');
  expect(code).not.toMatch(/toolbar|readOnly|placeholder|messages|tables/);
  const full = generatePlaygroundCode(styled, undefined, styleNames);
  expect(full).toContain('toolbar={<LabeledToolbar />}');
  expect(full).toContain('table: [cardWallTable],');
  const off = { ...styled, toolbar: false };
  expect(generatePlaygroundCode(off, undefined, styleNames)).not.toContain(
    'LabeledToolbar'
  );
});

test('the chat code is the button of the preview', async () => {
  const source = await read('site/components/playground/send-button.tsx');
  const button = source.slice(source.indexOf('export function')).trim();
  expect(generatePlaygroundCode(chat)).toContain(
    button.replace('export function', 'function')
  );
});

test('a style file exports one thing the page can pick by name', async () => {
  for (const id of builderStyleIds) {
    const module = await import(`../site/registry/${id}.tsx`);
    const name = Object.keys(module).find((key) => !key.endsWith('Panel'));
    expect([id, name]).toEqual([id, styleNames[id]]);
  }
});

const text = (words: string) => ({ type: 'text', text: words, mode: 'normal' });
const block = (type: string, ...children: object[]) => ({ type, children });
const savedState = (...children: object[]): SerializedEditorState =>
  JSON.parse(JSON.stringify({ root: block('root', ...children) }));
const wordsIn = (value: unknown) =>
  [...JSON.stringify(value).matchAll(/"text":"([^"]*)"/g)].map(([, it]) => it);

test('text stays when its block is no longer chosen', () => {
  const state = savedState(
    block(
      'list',
      block(
        'listitem',
        text('one'),
        block('list', block('listitem', text('two')))
      )
    ),
    block(
      'table',
      block(
        'tablerow',
        block('tablecell', block('paragraph', text('a'))),
        block('tablecell', block('paragraph', text('b')))
      )
    ),
    block('code', { ...text('let x'), type: 'code-highlight' }),
    { type: 'image', src: '/a.png', altText: 'A hill' },
    block('paragraph', { type: 'equation', equation: 'x^2', inline: true })
  );
  const plain = chosenBlocksState(state, []);
  expect(wordsIn(plain)).toEqual([
    'one',
    'two',
    'a',
    ' | ',
    'b',
    'let x',
    'A hill',
    'x^2',
  ]);
  expect(JSON.stringify(plain)).not.toMatch(/"(list|table|code|image)/);
  const [list] = chosenBlocksState(state, ['lists']).root.children;
  expect(list).toEqual(state.root.children[0]);
});

test('every choice has been measured: bun run size --builder', () => {
  const measured = new Set<string>(sizes.full.measured);
  expect(builderStyleIds.filter((id) => !measured.has(id))).toEqual([]);
  expect(sizes.blocks.measured).toEqual(
    expect.arrayContaining([...builderBlockIds])
  );
});

// Vite packs development builds while this says `test`.
const production = { ...process.env, NODE_ENV: 'production' };

/** Packs the code from the page as an app that already has HeroUI would. */
async function packed(config: PlaygroundConfig): Promise<number> {
  const folder = await mkdtemp(join(root, 'node_modules/.builder-'));
  try {
    const file = join(folder, 'app.tsx');
    await Bun.write(
      file,
      generatePlaygroundCode(config, undefined, styleNames)
    );
    const run = Bun.spawn(
      ['bun', '--smol', 'scripts/measure-size.ts', file, '--file', '--choice'],
      { cwd: root, env: production, stdout: 'pipe', stderr: 'inherit' }
    );
    const output = await new Response(run.stdout).text();
    return JSON.parse(output.split('\nbuilds:')[1]).pasted.bytes / 1024;
  } finally {
    await rm(folder, { recursive: true });
  }
}

test('the size on the page is within 5% of the packed code', async () => {
  const configs = { document, chat, everyBlock, styled };
  const results = [];
  for (const [name, config] of Object.entries(configs)) {
    const real = await packed(config);
    const shown = Math.round(editorSize(config));
    const isClose = Math.abs(shown / real - 1) <= 0.05;
    results.push({ name, shown, real: Math.round(real), isClose });
  }
  process.stdout.write(`${JSON.stringify(results)}\n`);
  expect(results.filter(({ isClose }) => !isClose)).toEqual([]);
}, 180_000);
