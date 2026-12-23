import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ambiguous,
  byHand,
  callables,
  elements,
  removedIn,
  types,
  values,
} from '../scripts/rename-api/names.ts';
import { oldNames } from '../scripts/rename-api/old-names.ts';
import { rewrite } from '../scripts/rename-api/rewrite.ts';
import { keepsItsNames } from '../scripts/rename-api/skipped.ts';
import { requiredVersion } from '../site/lib/panel-styles.ts';
import { isTemplateId } from '../site/lib/template-groups.ts';

const src = join(import.meta.dirname, '../src');

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

/** What the script makes of a file, run twice: the second run may not matter. */
function run(source: string, path = 'app/note.tsx') {
  const once = rewrite(path, source);
  expect(rewrite(path, once)).toBe(once);
  return flat(once);
}

test('two old names that became one are imported once', () => {
  expect(
    run(`import { Editor, EditorActionButton, EditorToggleButton } from 'heroui-editor';
const bar = <><EditorToggleButton command="heading-1" /><EditorActionButton action="undo" onAction={save}>x</EditorActionButton></>;`)
  ).toBe(
    `import { Editor, EditorButton } from 'heroui-editor'; const bar = <><EditorButton command="h1" /><EditorButton command="undo" onPress={save}>x</EditorButton></>;`
  );
});

test('functions, types and lists take their new name, also under an alias', () => {
  expect(
    run(`import { applyBlockType, editorBlocks, type EditorBlock, readCommentThreads as threads } from 'heroui-editor';
applyBlockType(editor, 'h1'); const all: EditorBlock[] = [...editorBlocks]; threads(editor);`)
  ).toBe(
    `import { setBlockType, blockIds, type BlockId, getCommentThreads as threads } from 'heroui-editor'; setBlockType(editor, 'h1'); const all: BlockId[] = [...blockIds]; threads(editor);`
  );
});

test('props change on our components and nowhere else', () => {
  expect(
    run(`const page = <Editor ariaLabel="Note" initialState={saved} floatingToolbar={false} />;
const other = <Chart ariaLabel="Sales" initialState={zoom} />;`)
  ).toBe(
    `const page = <Editor aria-label="Note" defaultValue={saved} selectionToolbar={false} />; const other = <Chart ariaLabel="Sales" initialState={zoom} />;`
  );
  expect(
    run('createElement(Editor, { ariaLabel: label, initialState });')
  ).toBe(
    `createElement(Editor, { 'aria-label': label, defaultValue: initialState });`
  );
});

test('types built from the props follow them', () => {
  expect(
    run(
      `type Mine = Pick<EditorProps, 'ariaLabel' | 'readOnly'>; type Start = EditorProps['initialState'];`
    )
  ).toBe(
    `type Mine = Pick<EditorProps, 'aria-label' | 'readOnly'>; type Start = EditorProps['defaultValue'];`
  );
});

test('a component of the same name that is not ours keeps it', () => {
  const own = `const SlashMenu = () => null; const page = <SlashMenu />;`;
  expect(run(own)).toBe(own);
  expect(
    run(
      `import { SlashMenu } from 'heroui-editor'; const page = <SlashMenu items={items} />;`
    )
  ).toBe(
    `import { EditorSlashMenu } from 'heroui-editor'; const page = <EditorSlashMenu items={items} />;`
  );
});

test('a label called like a function stays a label', () => {
  expect(
    run(`import { acceptAll } from 'heroui-editor';
const labels = { acceptAll: 'Accept all' }; acceptAll(editor); show(labels.acceptAll);`)
  ).toBe(
    `import { acceptAllSuggestions } from 'heroui-editor'; const labels = { acceptAll: 'Accept all' }; acceptAllSuggestions(editor); show(labels.acceptAll);`
  );
});

test('docs change in prose and in code, not in other languages', () => {
  expect(
    run(
      `Pass \`initialState\` or call \`applyLink\`. The slash menu is \`<SlashMenu>\`; see [Slash menu](/docs/slash-menu).

\`\`\`tsx
<Editor initialState={saved} />
\`\`\`

\`\`\`json
{ "initialState": 1 }
\`\`\`
`,
      'docs/note.mdx'
    )
  ).toBe(
    'Pass `defaultValue` or call `setLink`. The slash menu is `<EditorSlashMenu>`; see [Slash menu](/docs/slash-menu). ```tsx <Editor defaultValue={saved} /> ``` ```json { "initialState": 1 } ```'
  );
});

test('a language file names the new groups', () => {
  expect(
    run(
      `export const deDE = {
  diff: { accept: 'Annehmen' },
  floatingToolbar: { label: 'Auswahl' },
};`,
      'packages/heroui-editor/src/locales/de-DE.ts'
    )
  ).toBe(
    `export const deDE = { suggestions: { accept: 'Annehmen' }, selectionToolbar: { label: 'Auswahl' }, };`
  );
});

test('no name leads to another old name', () => {
  const table = { ...callables, ...values, ...types };
  for (const next of Object.values(table)) expect(table[next]).toBeUndefined();
  for (const { to } of Object.values(elements))
    if (to) expect(elements[to]).toBeUndefined();
  for (const name of ambiguous) expect(table[name]).toBeString();
});

test('the package still exports every old name', () => {
  const files = new Map(
    readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.tsx?$/.test(name) && !name.startsWith('deprecat'))
      .map((name) => [name, readFileSync(join(src, name), 'utf8')])
  );
  const bare = (text: string) =>
    text.slice(text.indexOf('/** @deprecated')).replace(/[\s,]+/g, '');
  // Out of date? Run `bun scripts/rename-api.ts`.
  expect(bare(readFileSync(join(src, 'deprecated-names.ts'), 'utf8'))).toBe(
    bare(oldNames(files))
  );
  expect(readFileSync(join(src, 'deprecation.ts'), 'utf8')).toContain(
    `const removedIn = '${removedIn}'`
  );
});

for (const folder of ['', 'zh-CN/'])
  test(`the ${folder || 'English '}upgrade page names every change`, () => {
    const page = readFileSync(
      join(import.meta.dirname, `../site/docs/${folder}upgrade-0-9.mdx`),
      'utf8'
    );
    const props = Object.values(elements).flatMap(({ props = {} }) =>
      Object.entries(props)
    );
    const names = [
      ...Object.entries({ ...callables, ...values, ...types }),
      ...props,
    ];
    const replaced = Object.keys(elements).filter((name) => elements[name].to);
    const exported = [
      'deprecated',
      'deprecated-names',
      'deprecated-buttons',
      'deprecated-table',
      'deprecated-menus',
    ]
      .map((name) =>
        readdirSync(src).find((file) => file.startsWith(`${name}.`))
      )
      .flatMap((file) => [
        ...readFileSync(join(src, file ?? ''), 'utf8').matchAll(
          /(?:^export (?:const|function|type|interface)|\*\/\n) +([\w$]+)/gm
        ),
      ])
      .map(([, name]) => name);
    const wanted = [
      ...names.flat(),
      ...Object.keys(byHand),
      ...replaced,
      ...exported,
    ];
    expect(wanted.filter((name) => !page.includes(name))).toEqual([]);
    expect(page.includes(removedIn)).toBe(true);
  });

test('every text gives the same version for the end of the old names', () => {
  const texts = [
    'CHANGELOG.md',
    'site/i18n/changelog.zh-CN.json',
    'site/docs/upgrade-0-9.mdx',
    'site/docs/zh-CN/upgrade-0-9.mdx',
    'site/i18n/messages/en/catalog-docs.ts',
    'site/i18n/messages/zh-CN/catalog-docs.ts',
    'site/lib/doc-catalog-project.ts',
  ].map((file) => readFileSync(join(import.meta.dirname, '..', file), 'utf8'));
  const ends =
    /Version ([\d.]+)\s(?:removes them|stops exporting)|keep working until ([\d.]+)\.|旧名字[到在] ([\d.]+) (?:才删|之前都能用)|([\d.]+) (?:不再导出|会删掉旧名字)/g;
  const named = texts.map((text) => [
    ...new Set([...text.matchAll(ends)].flatMap((found) => found.slice(1))),
  ]);
  for (const versions of named)
    expect(versions.filter(Boolean)).toEqual([removedIn]);
});

test('copied files ask for the release that has their names', () => {
  const folder = join(import.meta.dirname, '../site/registry');
  const fresh = new Set(
    [...Object.values({ ...callables, ...values, ...types }), 'EditorButton']
      // 0.6 had both names for these.
      .filter((name) => !name.startsWith('TriggerMenu'))
  );
  const late = readdirSync(folder).filter((file) => {
    // A template installs the newest editor along with it.
    if (isTemplateId(file.replace('.tsx', ''))) return false;
    const source = readFileSync(join(folder, file), 'utf8');
    const lists = source.matchAll(/\{([^}]*)\} from 'heroui-editor'/g);
    const names = [...lists].flatMap(([, list]) => list.match(/[\w$]+/g) ?? []);
    const [, minor] = requiredVersion(file.replace('.tsx', '')).split('.');
    return names.some((name) => fresh.has(name)) && Number(minor) < 9;
  });
  expect(late).toEqual([]);
});

test('the manual of the paid editor keeps the names of its own core version', () => {
  const home = '/work/packages/heroui-editor';
  for (const path of [
    'site/pro-manual/README.zh-CN.md',
    'site/docs/pro/pro-options.mdx',
    'site/docs/zh-CN/pro/pro-options.mdx',
    'CHANGELOG.md',
  ]) {
    expect(keepsItsNames(`${home}/${path}`)).toBe(true);
    expect(keepsItsNames(`${home}/${path}`.replaceAll('/', '\\'))).toBe(true);
  }
  for (const path of [
    'site/docs/editor.mdx',
    'site/components/pro/details.tsx',
  ])
    expect(keepsItsNames(`${home}/${path}`)).toBe(false);
});
