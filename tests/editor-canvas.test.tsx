import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveEditorCanvas } from '../src/editor-config.ts';
import { Editor, type EditorCanvas, type EditorProps } from '../src/index.ts';

function openingTag(html: string, marker: string) {
  const tag = html.match(new RegExp(`<div[^>]*${marker}[^>]*>`))?.[0];
  expect(tag, marker).toBeTruthy();
  return tag ?? '';
}

function render(props: EditorProps = {}) {
  return renderToStaticMarkup(<Editor {...props} />);
}

test('unknown canvas values fall back to the theme background', () => {
  expect(resolveEditorCanvas(undefined)).toBe('background');
  expect(resolveEditorCanvas('surface')).toBe('surface');
  expect(resolveEditorCanvas('transparent')).toBe('transparent');
  expect(resolveEditorCanvas('paper' as EditorCanvas)).toBe('background');
});

test('the default canvas follows background and foreground tokens', () => {
  const html = render({ statusBar: true });
  const frame = openingTag(html, 'data-editor-frame=""');
  const canvas = openingTag(html, 'data-editor-canvas="background"');
  const toolbar = openingTag(html, 'data-editor-toolbar=""');
  const slot = openingTag(html, 'data-toolbar-slot=""');

  expect(frame).toContain('border-separator');
  expect(frame).toContain('overflow-hidden');
  expect(frame).toContain('min-w-0');
  expect(frame).toContain('shadow-surface');
  expect(frame).not.toContain('bg-surface');
  expect(frame).not.toContain('bg-background');

  expect(canvas).toContain('bg-background');
  expect(canvas).toContain('text-foreground');
  expect(canvas).toContain('min-w-0');
  expect(canvas).toContain('flex-1');
  expect(canvas).not.toContain('bg-surface');

  expect(toolbar).toContain('bg-surface-secondary/35');
  expect(toolbar).toContain('border-b');
  expect(slot).toContain('bg-surface');
  expect(slot).toContain('text-surface-foreground');
  expect(html).toContain('bg-surface-secondary/30');
  expect(html.indexOf('data-editor-toolbar=""')).toBeLessThan(
    html.indexOf('contentEditable')
  );
  expect(html.indexOf('contentEditable')).toBeLessThan(html.indexOf('0 words'));
});

test('surface and transparent are explicit canvas modes', () => {
  const surface = openingTag(
    render({ canvas: 'surface' }),
    'data-editor-canvas="surface"'
  );
  expect(surface).toContain('bg-surface text-surface-foreground');
  expect(surface).not.toContain('bg-background');
  expect(surface).not.toContain('bg-transparent');

  const clear = openingTag(
    render({ canvas: 'transparent' }),
    'data-editor-canvas="transparent"'
  );
  expect(clear).toContain('bg-transparent');
  expect(clear).toContain('text-foreground');
  expect(clear).not.toContain('bg-background');
  expect(clear).not.toContain('bg-surface ');
});

test('a bottom toolbar and the status bar stay outside the canvas', () => {
  const html = render({ statusBar: true, toolbarPosition: 'bottom' });
  const content = html.indexOf('contentEditable');
  const canvas = html.indexOf('data-editor-canvas="background"');
  const toolbar = html.indexOf('data-editor-toolbar=""');
  const words = html.indexOf('0 words');
  expect(canvas).toBeGreaterThan(-1);
  expect(canvas).toBeLessThan(content);
  expect(content).toBeLessThan(toolbar);
  expect(toolbar).toBeLessThan(words);
  const bar = openingTag(html, 'data-editor-toolbar=""');
  expect(bar).toContain('border-t');
  expect(bar).toContain('bg-surface-secondary/35');
});
