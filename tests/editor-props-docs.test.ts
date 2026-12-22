import { expect, test } from 'bun:test';
import ts from 'typescript';

const read = async (path: string) =>
  ts.createSourceFile(
    path,
    await Bun.file(new URL(`../src/${path}`, import.meta.url)).text(),
    ts.ScriptTarget.Latest,
    true
  );

/** Without one, the prop is simply off or empty. */
const noDefault = new Set([
  'children',
  'className',
  'contentClassName',
  'defaultValue',
]);

async function props() {
  const found = new Map<string, { text: string; initial?: string }>();
  for (const statement of (await read('editor-props.ts')).statements) {
    if (!ts.isInterfaceDeclaration(statement)) continue;
    if (statement.name.text !== 'EditorProps') continue;
    for (const member of statement.members) {
      if (!member.name || !ts.isPropertySignature(member)) continue;
      const tags = ts.getJSDocTags(member);
      const initial = tags.find((tag) => tag.tagName.text === 'default');
      found.set(member.name.getText().replaceAll("'", ''), {
        text:
          ts.getTextOfJSDocComment(
            ts.getJSDocCommentsAndTags(member).find(ts.isJSDoc)?.comment
          ) ?? '',
        initial: ts.getTextOfJSDocComment(initial?.comment),
      });
    }
  }
  return found;
}

/** `const { emoji = true } = …` and `({ toolbar = true }: EditorProps)`. */
async function applied() {
  const found = new Map<string, string>();
  const visit = (node: ts.Node) => {
    if (ts.isBindingElement(node) && node.initializer)
      found.set(
        (node.propertyName ?? node.name).getText(),
        node.initializer.getText()
      );
    ts.forEachChild(node, visit);
  };
  visit(await read('editor.tsx'));
  return found;
}

test('every Editor prop says what it does', async () => {
  const silent = [...(await props())].filter(([, { text }]) => !text.trim());
  expect(silent.map(([name]) => name)).toEqual([]);
});

test('every switch of Editor names its default, the one the code uses', async () => {
  const documented = await props();
  const source = await read('editor-props.ts');
  const switches = [...documented.keys()].filter(
    (name) =>
      !noDefault.has(name) &&
      new RegExp(`^  ${name}\\?: [^;]*boolean`, 'm').test(source.text)
  );
  expect(switches.length).toBeGreaterThan(15);
  expect(switches.filter((name) => !documented.get(name)?.initial)).toEqual([]);

  const code = await applied();
  for (const worked of ['equations', 'extensions']) code.delete(worked);
  for (const [name, initial] of code)
    if (documented.has(name))
      expect(`${name}: ${documented.get(name)?.initial}`).toBe(
        `${name}: ${initial}`
      );
});
