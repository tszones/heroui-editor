import { expect, test } from 'bun:test';
import { $getRoot, createEditor, type LexicalEditor } from 'lexical';
import {
  fillVariables,
  registerVariables,
  VariableNode,
} from '../site/examples/variables.tsx';
import {
  exportMarkdown,
  exportText,
  importMarkdown,
} from '../src/document-io.ts';
import { renderDocumentHtml } from '../src/reader.tsx';
import { extensionNodes } from './reader-editor.ts';

const variables = [
  { id: 'name', label: 'Name', fallback: 'there' },
  { id: 'company', label: 'Company', fallback: 'your team' },
];

function open(markdown: string): LexicalEditor {
  const editor = createEditor({
    nodes: [...extensionNodes(), VariableNode],
    onError: (error) => {
      throw error;
    },
  });
  registerVariables(editor, variables);
  importMarkdown(editor, markdown);
  return editor;
}

const fill =
  (values: Record<string, string>) =>
  (document: Parameters<typeof fillVariables>[0]) =>
    fillVariables(
      document,
      (id) =>
        values[id] || variables.find((item) => item.id === id)?.fallback || ''
    );

const template = 'Hi **{{ name }}**, {{company}} and {{company}}: {{other}}.';

test('placeholders in Markdown become whole variables with their format', () => {
  const editor = open(template);
  const nodes = editor.read(() =>
    $getRoot()
      .getAllTextNodes()
      .filter((node) => node instanceof VariableNode)
      .map((node) => [
        node.getTextContent(),
        node.isToken(),
        node.hasFormat('bold'),
      ])
  );
  expect(nodes).toEqual([
    ['Name', true, true],
    ['Company', true, false],
    ['Company', true, false],
  ]);
  expect(exportText(editor)).toContain('{{other}}');
});

test('exports have the values, and the fallback for a missing one', () => {
  const editor = open(template);
  const prepare = fill({ name: 'Mina' });
  const filled = 'Hi **Mina**, your team and your team: {{other}}.';
  expect(exportMarkdown(editor, { prepare })).toBe(filled);
  expect(exportText(editor, { prepare })).toBe(filled.replaceAll('**', ''));
  expect(exportText(editor)).toContain('Hi Name, Company');
});

test('the template goes out and comes back unchanged', () => {
  const editor = open(template);
  const prepare = (document: Parameters<typeof fillVariables>[0]) =>
    fillVariables(document, (id) => `{{${id}}}`);
  const markdown = exportMarkdown(editor, { prepare });
  expect(markdown).toBe(template.replace('{{ name }}', '{{name}}'));
  const before = JSON.stringify(editor.getEditorState());
  importMarkdown(editor, markdown);
  expect(JSON.stringify(editor.getEditorState())).toBe(before);
});

test('saved documents keep the variable and a server can fill them', () => {
  const editor = open('Hi {{name}}');
  const saved = JSON.parse(JSON.stringify(editor.getEditorState()));
  expect(saved.root.children[0].children[1]).toMatchObject({
    type: 'variable',
    variable: 'name',
    text: 'Name',
  });
  const html = renderDocumentHtml(
    fill({ name: '<img src=x onerror=alert(1)>' })(saved)
  );
  expect(html).toContain('&lt;img');
  expect(html).not.toContain('<img');
});

test('inline code keeps the braces', () => {
  const editor = open('Write `{{name}}`');
  expect(exportText(editor)).toBe('Write {{name}}');
});
