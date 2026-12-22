import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { $getRoot, createEditor, type LexicalEditor } from 'lexical';
import { renderToStaticMarkup } from 'react-dom/server';
import { BlockEditor } from '../src/block-editor.tsx';
import { headings } from '../src/blocks-basic.tsx';
import { currentProps } from '../src/deprecated-props.ts';
import { resolveEditorMessages } from '../src/editor-messages.tsx';
import { defineTrigger } from '../src/extend.ts';
import {
  Editor,
  EditorMessagesProvider,
  useEditorMessages,
} from '../src/index.ts';
import { registerFullMarkdown } from '../src/markdown-full.ts';
import { openDocument } from '../src/open-document.ts';

let hints: ReturnType<typeof spyOn<Console, 'warn'>>;
beforeEach(() => {
  hints = spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  hints.mockRestore();
});

/** Two kinds of blocks, with the Markdown rules `Editor` registers. */
function setup(): LexicalEditor {
  const editor = createEditor({
    nodes: [HeadingNode, QuoteNode],
    onError(error) {
      throw error;
    },
  });
  registerFullMarkdown(editor);
  return editor;
}

const open = (
  editor: LexicalEditor,
  value: Parameters<typeof openDocument>[1]
) =>
  new Promise<void>((resolve, reject) => {
    openDocument(editor, value, (error) => (error ? reject(error) : resolve()));
  });

const blocks = (editor: LexicalEditor) =>
  editor.read(() =>
    $getRoot()
      .getChildren()
      .map((block) => `${block.getType()}: ${block.getTextContent()}`)
  );

test('current names give no hint', () => {
  renderToStaticMarkup(
    <EditorMessagesProvider messages={{ suggestions: { acceptAll: 'Yes' } }}>
      <Editor
        aria-label="Note"
        defaultValue="# Title"
        onChange={() => {}}
        selectionToolbar
        variants={{ selectionToolbar: 'pill' }}
      />
    </EditorMessagesProvider>
  );
  expect(hints).not.toHaveBeenCalled();
});

test('a group written over spread messages wins under either name', () => {
  const all = resolveEditorMessages({ suggestions: { acceptAll: 'Yes' } });
  const label = 'Format';
  for (const written of [
    { selectionToolbar: { label } },
    { floatingToolbar: { label } },
  ]) {
    const next = resolveEditorMessages({ ...all, ...written });
    expect(next.selectionToolbar.label).toBe(label);
    expect(next.floatingToolbar.label).toBe(label);
    expect(next.suggestions.acceptAll).toBe('Yes');
  }
});

test('a document starts from an object, a JSON string or Markdown', async () => {
  const first = setup();
  await open(first, '# Title\n\nText with **bold**.');
  expect(blocks(first)).toEqual([
    'heading: Title',
    'paragraph: Text with bold.',
  ]);

  const state = first.getEditorState().toJSON();
  for (const saved of [state, JSON.stringify(state)]) {
    const next = setup();
    // JSON is there at once.
    void open(next, saved);
    expect(next.getEditorState().toJSON()).toEqual(state);
  }
});

test('Markdown for blocks the editor lacks stays readable text', async () => {
  const editor = setup();
  await open(editor, '{{ name }}\n\n- one\n- two');
  expect(blocks(editor).join('\n')).toContain('{{ name }}');
  expect(blocks(editor).join('\n')).toContain('two');
});

test('a damaged document is an error, not text', async () => {
  const editor = setup();
  for (const value of ['{"root":{"children":[', '{}'])
    await expect(open(editor, value)).rejects.toThrow();
});

test('the props of 0.5.0 arrive under their current names', () => {
  const saved = '{"root":{}}';
  expect(
    currentProps({
      ariaLabel: 'Notes',
      floatingToolbar: false,
      initialState: saved,
      placeholder: 'Write',
    })
  ).toEqual({
    'aria-label': 'Notes',
    defaultValue: saved,
    placeholder: 'Write',
    selectionToolbar: false,
  });
  expect(hints).toHaveBeenCalledTimes(3);
  // The old prop never read Markdown, so broken text must stay an error.
  expect(currentProps({ initialState: 'oops' })).toEqual({
    defaultValue: '{}',
  });
  expect(currentProps({ initialState: null })).toEqual({ defaultValue: null });
  expect(currentProps({ 'aria-label': 'New', ariaLabel: 'Old' })).toEqual({
    'aria-label': 'New',
  });
});

function Wording() {
  const messages = useEditorMessages();
  return (
    <p>
      {messages.suggestions.acceptAll} {messages.diff.acceptAll}{' '}
      {messages.selectionToolbar.label} {messages.floatingToolbar.label}
    </p>
  );
}

test('messages and variants take both spellings', () => {
  const html = renderToStaticMarkup(
    <EditorMessagesProvider
      messages={{
        diff: { acceptAll: 'Alle' },
        floatingToolbar: { label: 'Leiste' },
      }}
    >
      <Wording />
    </EditorMessagesProvider>
  );
  expect(html).toContain('Alle Alle Leiste Leiste');

  const both = [
    <Editor key="old" variants={{ floatingToolbar: 'pill' }} />,
    <Editor key="new" variants={{ selectionToolbar: 'pill' }} />,
  ].map((element) => renderToStaticMarkup(element));
  for (const markup of both)
    expect(markup).toContain('data-editor-variant-floating-toolbar="pill"');
});

test('the accessible name reaches the text field', () => {
  expect(renderToStaticMarkup(<Editor aria-label="Meeting notes" />)).toContain(
    'aria-label="Meeting notes"'
  );
});

test('BlockEditor takes both spellings of its props too', () => {
  for (const name of [{ 'aria-label': 'Reply' }, { ariaLabel: 'Reply' }])
    expect(
      renderToStaticMarkup(<BlockEditor blocks={[headings]} {...name} />)
    ).toContain('aria-label="Reply"');
});

test('suggestionMenus names defineTrigger, and extensions keep the old message groups', () => {
  let toolbar: string | undefined;
  function Read() {
    toolbar = useEditorMessages().floatingToolbar?.label;
    return null;
  }
  renderToStaticMarkup(
    <Editor
      extensions={[
        defineTrigger({ trigger: '#', label: 'Topics', items: () => [] }),
      ]}
      messages={{ selectionToolbar: { label: 'Format' } }}
    >
      <Read />
    </Editor>
  );
  expect(toolbar).toBe('Format');
  renderToStaticMarkup(
    <Editor suggestionMenus={[{ trigger: '#', items: () => [] }]} />
  );
  expect(hints.mock.calls.flat().join('\n')).toContain('`defineTrigger`');
});
