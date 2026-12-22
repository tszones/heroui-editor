import { expect, spyOn, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Editor,
  EditorActionButton,
  EditorCommandButton,
  EditorToggleButton,
} from '../src/index.ts';

test('the three buttons of 0.8 still render', () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {});
  const html = renderToStaticMarkup(
    <Editor
      toolbar={
        <>
          <EditorToggleButton command="heading-1">H</EditorToggleButton>
          <EditorActionButton action="undo" />
          <EditorActionButton label="Mine" onAction={() => undefined} />
          <EditorCommandButton
            isActive
            label="Stamp"
            onCommand={() => undefined}
          />
        </>
      }
    />
  );
  expect(html).toContain('data-editor-control="h1"');
  expect(html).toContain('data-editor-control="undo"');
  expect(html).toContain('aria-label="Mine"');
  expect(html).toMatch(/aria-label="Stamp"[^>]*aria-pressed="true"/);
  const hints = warn.mock.calls.map(([text]) => String(text)).join('\n');
  expect(hints).toContain('EditorToggleButton is now EditorButton');
  expect(hints).toContain('`onCommand` is `onPress`');
  warn.mockRestore();
});
