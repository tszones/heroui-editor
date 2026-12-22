import { expect, test } from 'bun:test';
import { Editor } from 'heroui-editor';
import { renderToString } from 'react-dom/server';

test('full screen adds nothing to an editor that does not ask for it', () => {
  const plain = renderToString(<Editor />);
  const full = renderToString(<Editor fullscreen />);
  expect(plain).toContain('role="toolbar"');
  expect(plain.length).toBeLessThan(full.length);
  expect(plain).not.toContain('data-editor-overlay-root');
});
