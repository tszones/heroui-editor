import { expect, test } from 'bun:test';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { renderToStaticMarkup } from 'react-dom/server';
import { Editor } from '../src/index.ts';
import {
  EditorActionButton,
  EditorCommandButton,
  EditorToggleButton,
} from '../src/toolbar-primitives.tsx';
import {
  missingEditorControlsError,
  useEditorSelector,
} from '../src/use-editor-selector.ts';

function Probe() {
  const bold = useEditorSelector((state) => state.selection.bold);
  return <span>{bold ? 'on' : 'off'}</span>;
}

test('toolbar primitives render inside Editor with accessible names', () => {
  const html = renderToStaticMarkup(
    <Editor
      messages={{
        commands: { undo: '撤销' },
        formats: { bold: '加粗' },
        moreFormats: { clear: '清除格式' },
      }}
      toolbar={
        <>
          <EditorToggleButton command="bold" />
          <EditorActionButton action="undo" />
          <EditorActionButton action="clearFormatting" />
          <EditorCommandButton label="Stamp" onCommand={() => undefined} />
        </>
      }
    />
  );
  expect(html).toContain('aria-label="加粗"');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('data-editor-control="bold"');
  expect(html).toContain('aria-label="撤销"');
  expect(html).toContain('aria-label="清除格式"');
  expect(html).toContain('aria-label="Stamp"');
  expect(html).not.toContain('aria-label="Outline"');
  expect(html).not.toContain('aria-label="Bold"');
});

test('read-only Editor still hides a custom toolbar', () => {
  const html = renderToStaticMarkup(
    <Editor readOnly toolbar={<EditorToggleButton command="italic" />} />
  );
  expect(html).not.toContain('data-editor-control="italic"');
  expect(html).not.toContain('role="toolbar"');
});

test('primitives and the selector throw outside a composer', () => {
  expect(() =>
    renderToStaticMarkup(<EditorToggleButton command="code" />)
  ).toThrow(missingEditorControlsError);
  expect(() => renderToStaticMarkup(<Probe />)).toThrow(
    missingEditorControlsError
  );
  expect(() =>
    renderToStaticMarkup(
      <LexicalComposer
        initialConfig={{
          namespace: 'toolbar-primitives',
          onError(error: Error) {
            throw error;
          },
        }}
      >
        <EditorActionButton onAction={() => undefined} />
      </LexicalComposer>
    )
  ).toThrow('EditorActionButton requires a label');
});
