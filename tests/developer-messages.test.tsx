import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CommentsPanel,
  DocumentToolbar,
  Editor,
  EditorButton,
  EditorColorMenu,
  EditorFindPanel,
  EditorSelectionToolbar,
  EditorSlashMenu,
  EditorStatusBar,
  EditorToolbar,
  FindPanel,
  SelectionToolbar,
  SuggestionsPanel,
  useBlockTypes,
  useDocumentOutline,
  useDocumentStats,
  usePendingSuggestions,
  useSelectionState,
} from '../src/index.ts';

let errors: ReturnType<typeof spyOn<Console, 'error'>>;
beforeEach(() => {
  errors = spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

function Hook({ read }: { read: () => unknown }) {
  read();
  return null;
}

const outside: Record<string, ReactElement> = {
  EditorToolbar: <EditorToolbar />,
  EditorButton: <EditorButton command="bold" />,
  EditorColorMenu: <EditorColorMenu />,
  EditorSelectionToolbar: <EditorSelectionToolbar />,
  EditorSlashMenu: <EditorSlashMenu />,
  EditorFindPanel: <EditorFindPanel />,
  EditorStatusBar: <EditorStatusBar />,
  DocumentToolbar: <DocumentToolbar>x</DocumentToolbar>,
  FindPanel: <FindPanel side="top">x</FindPanel>,
  SelectionToolbar: <SelectionToolbar>x</SelectionToolbar>,
  CommentsPanel: <CommentsPanel />,
  SuggestionsPanel: <SuggestionsPanel />,
  useSelectionState: <Hook read={() => useSelectionState()} />,
  useDocumentStats: <Hook read={() => useDocumentStats()} />,
  useDocumentOutline: <Hook read={() => useDocumentOutline()} />,
  useBlockTypes: <Hook read={() => useBlockTypes()} />,
};

for (const [name, element] of Object.entries(outside))
  test(`${name} outside an editor says where to put it`, () => {
    expect(() => renderToStaticMarkup(element)).toThrow(/inside <Editor>/);
  });

test('null stands for an editor that is not ready yet', () => {
  function Outside() {
    const { words, isEmpty } = useDocumentStats({ editor: null });
    const pending = usePendingSuggestions({ editor: null });
    const { entries } = useDocumentOutline({ editor: null });
    return (
      <>
        <p>{`${words} ${isEmpty} ${pending.length} ${entries.length}`}</p>
        <CommentsPanel editor={null} />
        <SuggestionsPanel editor={null} />
      </>
    );
  }
  const html = renderToStaticMarkup(<Outside />);
  expect(html).toContain('<p>0 true 0 0</p>');
  expect(html).toContain('data-pending-count="0"');
});

test('a prop of another editor names ours, once', () => {
  const props = {
    'aria-label': 'Note',
    value: 'Hello',
    editable: false,
    bubbleMenu: true,
  };
  renderToStaticMarkup(<Editor {...props} />);
  renderToStaticMarkup(<Editor {...props} />);
  const said = errors.mock.calls.map(([message]) => String(message));
  expect(said).toHaveLength(3);
  expect(said[0]).toContain('Editor has no `value`. Use `defaultValue`');
  expect(said[1]).toContain('`readOnly`');
  expect(said[2]).toContain('`selectionToolbar`');
});

test('an unknown block id lists the ones there are', () => {
  const blocks = JSON.parse('["heading"]');
  renderToStaticMarkup(<Editor blocks={blocks} />);
  expect(String(errors.mock.calls[0]?.[0])).toMatch(
    /unknown ids: heading\. Use any of: paragraph, h1/
  );
});
