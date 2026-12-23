import { expect, test } from 'bun:test';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { renderToStaticMarkup } from 'react-dom/server';
import { EditorButton } from '../src/editor-button.tsx';
import { Editor, ImageDeleteButton, ImageToolbar } from '../src/index.ts';
import { missingEditorError } from '../src/use-editor-instance.ts';
import { useEditorSelector } from '../src/use-editor-selector.ts';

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
          <EditorButton command="bold" />
          <EditorButton command="undo" />
          <EditorButton command="clearFormatting" />
          <EditorButton label="Stamp" onPress={() => undefined} />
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
    <Editor readOnly toolbar={<EditorButton command="italic" />} />
  );
  expect(html).not.toContain('data-editor-control="italic"');
  expect(html).not.toContain('role="toolbar"');
});

test('primitives and the selector throw outside a composer', () => {
  expect(() => renderToStaticMarkup(<EditorButton command="code" />)).toThrow(
    missingEditorError
  );
  expect(() => renderToStaticMarkup(<Probe />)).toThrow(missingEditorError);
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
        <EditorButton label="" onPress={() => undefined} />
      </LexicalComposer>
    )
  ).toThrow('EditorButton needs `command`');
});

test('a misspelled command names the ones there are', () => {
  const typo = JSON.parse('"boldd"');
  expect(() =>
    renderToStaticMarkup(<Editor toolbar={<EditorButton command={typo} />} />)
  ).toThrow('has no command "boldd". Use one of bold, italic');
});

test('built-in commands bring an icon, and children replace it', () => {
  const html = renderToStaticMarkup(
    <Editor
      toolbar={
        <>
          <EditorButton command="h2" />
          <EditorButton command="undo">Back</EditorButton>
        </>
      }
    />
  );
  expect(html).toMatch(/data-editor-control="h2"[^>]*><svg/);
  expect(html).toMatch(/data-editor-control="undo"[^>]*>Back</);
});

test('an image toolbar of your own renders on the server', () => {
  const html = renderToStaticMarkup(
    <Editor
      aria-label="Note"
      imageToolbar={
        <ImageToolbar>
          <ImageDeleteButton />
        </ImageToolbar>
      }
    />
  );
  expect(html).toContain('aria-label="Note"');
});
