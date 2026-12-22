import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Editor, EditorToolbar } from '../src/index.ts';

function NoteToolbar() {
  return <div data-custom-toolbar="">Notes</div>;
}

function at(html: string, marker: string) {
  const index = html.indexOf(marker);
  expect(index).toBeGreaterThan(-1);
  return index;
}

test('the default editor keeps the full toolbar above the document', () => {
  const html = renderToStaticMarkup(<Editor />);
  expect(at(html, 'data-toolbar-position="top"')).toBeLessThan(
    at(html, 'contentEditable')
  );
  expect(at(html, 'data-editor-toolbar=""')).toBeLessThan(
    at(html, 'contentEditable')
  );
  expect(html).toContain('data-toolbar-variant="full"');
  expect(html).toContain('aria-label="Formatting"');
  expect(html).toContain('aria-label="Outline"');
  expect(html).toContain('aria-label="Document"');
  expect(html).toContain('shadow-surface');
  expect(html).not.toContain('shadow-none');
  const toolbar = html.match(/<div[^>]*data-editor-toolbar=""[^>]*>/)?.[0];
  expect(toolbar).toContain('border-b');
  expect(toolbar).not.toContain('border-t');
  expect(toolbar).toContain('data-toolbar-position="top"');
});

test('a bottom toolbar follows the document and stays before the status bar', () => {
  const html = renderToStaticMarkup(
    <Editor toolbarPosition="bottom" statusBar aria-label="Note" />
  );
  const content = at(html, 'contentEditable');
  const toolbar = at(html, 'data-editor-toolbar=""');
  const status = at(html, '0 words');
  expect(content).toBeLessThan(toolbar);
  expect(toolbar).toBeLessThan(status);
  expect(html).toContain('aria-label="Note"');
  expect(html).toContain('aria-label="Formatting"');
  expect(html).toContain('role="toolbar"');
  const bar = html.match(/<div[^>]*data-editor-toolbar=""[^>]*>/)?.[0];
  expect(bar).toContain('border-t');
  expect(bar).not.toContain('border-b');
  expect(html).toContain('data-editor-floating-toolbar');
});

test('a custom toolbar uses the same position and hides in read-only mode', () => {
  const top = renderToStaticMarkup(
    <Editor toolbar={<NoteToolbar />} toolbarPosition="top" />
  );
  expect(at(top, 'data-custom-toolbar')).toBeLessThan(
    at(top, 'contentEditable')
  );
  const bottom = renderToStaticMarkup(
    <Editor toolbar={<NoteToolbar />} toolbarPosition="bottom" />
  );
  expect(at(bottom, 'contentEditable')).toBeLessThan(
    at(bottom, 'data-custom-toolbar')
  );
  expect(bottom).toContain('data-toolbar-variant="custom"');
  const readOnly = renderToStaticMarkup(
    <Editor toolbar={<NoteToolbar />} toolbarPosition="bottom" readOnly />
  );
  expect(readOnly).not.toContain('data-custom-toolbar');
  expect(readOnly).toContain('data-readonly="true"');
  expect(readOnly).toContain('contentEditable');
});

test('a copied EditorToolbar follows the editor toolbarPosition', () => {
  const html = renderToStaticMarkup(
    <Editor toolbar={<EditorToolbar />} toolbarPosition="bottom" />
  );
  expect(at(html, 'contentEditable')).toBeLessThan(
    at(html, 'data-editor-toolbar=""')
  );
  expect(html).toContain('data-toolbar-position="bottom"');
  expect(html).toContain('aria-label="Outline"');
});

test('the compact toolbar keeps core controls and drops secondary chrome', () => {
  const html = renderToStaticMarkup(
    <Editor toolbar="compact" aria-label="Note" />
  );
  expect(html).toContain('data-toolbar-variant="compact"');
  expect(html).toContain('aria-label="Bold"');
  expect(html).toContain('aria-label="Find and replace"');
  expect(html).toContain('aria-label="Undo"');
  expect(html).toContain('aria-label="Formatting"');
  expect(html).not.toContain('aria-label="Outline"');
  expect(html).not.toContain('aria-label="Insert table"');
  expect(html).toContain('shadow-none');
  expect(html).toContain('py-2');
  expect(html).not.toContain('py-4');
  expect(html).toContain('flex-nowrap');
  expect(html).toContain('overflow-x-auto');
  expect(html).toContain('overflow-hidden');
  expect(html).toContain('min-w-0');
  expect(at(html, 'data-editor-toolbar=""')).toBeLessThan(
    at(html, 'contentEditable')
  );
  const bottom = renderToStaticMarkup(
    <Editor toolbar="compact" toolbarPosition="bottom" />
  );
  expect(at(bottom, 'contentEditable')).toBeLessThan(
    at(bottom, 'data-editor-toolbar=""')
  );
  expect(bottom).not.toContain('aria-label="Outline"');
});

test('hiding the toolbar keeps find above the document even when position is bottom', () => {
  const html = renderToStaticMarkup(
    <Editor toolbar={false} toolbarPosition="bottom" />
  );
  expect(html).not.toContain('data-editor-toolbar=""');
  expect(html).not.toContain('aria-label="Formatting"');
  expect(html).toContain('aria-label="Selection formatting"');
  expect(html).toContain('data-toolbar-variant="hidden"');
  expect(html).toContain('contentEditable');
});
