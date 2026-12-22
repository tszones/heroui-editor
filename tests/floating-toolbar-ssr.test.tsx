import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Editor, EditorSelectionToolbar } from '../src/index.ts';

test('floating toolbar renders hidden on the server without a document', () => {
  expect(typeof document).toBe('undefined');
  const html = renderToStaticMarkup(
    <Editor toolbar={false} selectionToolbar={false}>
      <EditorSelectionToolbar />
    </Editor>
  );
  const toolbar = html.match(
    /<div[^>]*data-editor-floating-toolbar[^>]*>/
  )?.[0];
  expect(toolbar).toBeDefined();
  expect(toolbar).toContain('role="toolbar"');
  expect(toolbar).toContain('visibility:hidden');
});
