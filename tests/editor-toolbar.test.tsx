import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicEditor } from '../site/registry/basic-editor.tsx';
import { EditorFrame } from '../src/editor-frame.tsx';
import { EditorLabelProvider } from '../src/editor-label.tsx';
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

test('the default toolbar keeps a single row without a scroll bar', () => {
  const html = renderToStaticMarkup(<Editor />);
  const at = html.indexOf('role="toolbar"');
  const row = html.slice(at).match(/<div class="[^"]*flex-nowrap[^"]*"/)?.[0];
  // Wrapping every control collapses the fixed-height editor area. What does
  // not fit moves into a menu; phones get a separate core row.
  expect(row).toBeDefined();
  expect(row).not.toContain('flex-wrap');
  expect(row).toContain('overflow-x-clip');
});

test('narrow screens pin bold, lists and undo before the scrolling overflow', () => {
  const html = renderToStaticMarkup(<Editor />);
  const coreAt = html.indexOf('data-toolbar-core=""');
  const overflowAt = html.indexOf('data-toolbar-overflow=""');
  expect(coreAt).toBeGreaterThan(-1);
  expect(overflowAt).toBeGreaterThan(coreAt);
  const core = html.slice(coreAt, overflowAt);
  expect(core).toContain('aria-label="Bold"');
  expect(core).toContain('aria-label="Bulleted list"');
  expect(core).toContain('aria-label="Numbered list"');
  expect(core).toContain('aria-label="Undo"');
  expect(core).toContain('aria-label="Redo"');
  expect(core).not.toContain('aria-label="Insert table"');
  expect(html).toContain('pointer-coarse:@max-[30rem]/toolbar:flex');
  expect(html).toContain('scroll-shadow');
  const compact = renderToStaticMarkup(<Editor toolbar="compact" />);
  expect(compact).not.toContain('data-toolbar-core=""');
  expect(compact).toContain('overflow-x-clip');
});

test('the default toolbar renders no arrow scroll buttons or overflow placeholders', () => {
  const html = renderToStaticMarkup(<Editor />);
  expect(html).not.toContain('Scroll toolbar left');
  expect(html).not.toContain('Scroll toolbar right');
  expect(html).not.toMatch(/aria-label="Scroll[^"]*"/);
  expect(html).not.toMatch(/title="Scroll[^"]*"/);
});

test('the label provider names editors that do not pass ariaLabel', () => {
  const html = renderToStaticMarkup(
    <EditorLabelProvider label="Media embeds example">
      <Editor />
    </EditorLabelProvider>
  );
  expect(html).toContain('aria-label="Media embeds example"');
  const explicit = renderToStaticMarkup(
    <EditorLabelProvider label="Ignored">
      <Editor aria-label="Explicit name" />
    </EditorLabelProvider>
  );
  expect(explicit).toContain('aria-label="Explicit name"');
});

test('table hover actions prop is accepted in both states', () => {
  const defaults = renderToStaticMarkup(<Editor />);
  expect(defaults).toContain('data-table-label="Table"');
  const hidden = renderToStaticMarkup(<Editor tableHoverActions={false} />);
  expect(hidden).toContain('data-table-label="Table"');
  const shown = renderToStaticMarkup(<Editor tableHoverActions />);
  expect(shown).toContain('data-table-label="Table"');
});

test('a load failure prevents custom controls from mounting', () => {
  const html = renderToStaticMarkup(
    <EditorFrame
      ariaLabel="Note"
      blockHandle={false}
      selectionToolbar={false}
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
