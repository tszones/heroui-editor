import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicEditor } from '../site/registry/basic-editor.tsx';
import { EditorFrame } from '../src/editor-frame.tsx';
import { Editor } from '../src/index.ts';

test('the original toolbar renders on the server and can still be disabled', () => {
  const html = renderToStaticMarkup(<Editor />);
  expect(html).toContain('aria-label="Formatting"');
  expect(html).toContain('aria-label="Outline"');
  const hidden = renderToStaticMarkup(<Editor toolbar={false} />);
  expect(hidden).not.toContain('aria-label="Formatting"');
  expect(hidden).toContain('aria-label="Selection formatting"');
});

test('the copied toolbar runs inside the editor with translated labels', () => {
  const html = renderToStaticMarkup(
    <BasicEditor
      messages={{ formats: { bold: '加粗' }, commands: { undo: '撤销' } }}
    />
  );
  expect(html).toContain('aria-label="加粗"');
  expect(html).toContain('aria-label="撤销"');
  expect(html).not.toContain('aria-label="Outline"');
  expect(html.match(/role="toolbar"/g)).toHaveLength(1);
});

test('host overrides and read-only mode take precedence over the copied toolbar', () => {
  expect(renderToStaticMarkup(<BasicEditor toolbar={true} />)).toContain(
    'aria-label="Outline"'
  );
  expect(renderToStaticMarkup(<BasicEditor toolbar={false} />)).not.toContain(
    'role="toolbar"'
  );
  expect(renderToStaticMarkup(<BasicEditor readOnly />)).not.toContain(
    'role="toolbar"'
  );
});

test('the default toolbar keeps a single row and scrolls instead of wrapping', () => {
  const html = renderToStaticMarkup(<Editor />);
  const toolbar = html.match(/<[^>]*role="toolbar"[^>]*>/)?.[0];
  expect(toolbar).toBeDefined();
  // Wrapping collapses the fixed-height editor area on narrow screens: the
  // toolbar grows to several rows and squeezes the `flex-1` content to zero.
  expect(toolbar).toContain('flex-nowrap');
  expect(toolbar).not.toContain('flex-wrap');
  expect(toolbar).toContain('overflow-x-auto');
});

test('a load failure prevents custom controls from mounting', () => {
  const html = renderToStaticMarkup(
    <EditorFrame
      ariaLabel="Note"
      blockHandle={false}
      floatingToolbar={false}
      slashMenu={false}
      loadError="Cannot load"
      placeholder={null}
      readOnly={false}
      statusBar={false}
      toolbar={<button type="button">Custom</button>}
    >
      {null}
    </EditorFrame>
  );
  expect(html).toContain('role="alert"');
  expect(html).not.toContain('Custom');
});
