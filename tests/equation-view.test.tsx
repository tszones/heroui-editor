import { expect, test } from 'bun:test';
import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { createEditor } from 'lexical';
import { renderToStaticMarkup } from 'react-dom/server';
import { EquationView } from '../src/equation-view.tsx';

function markup(locale?: string) {
  const editor = createEditor();
  return renderToStaticMarkup(
    <LexicalComposerContext.Provider
      value={[editor, { getTheme: () => undefined }]}
    >
      <EquationView nodeKey="1" latex="a^2 + b^2 = c^2" inline />
    </LexicalComposerContext.Provider>
  );
}

test('an equation button hides the formula from its name and keeps readable text', () => {
  const html = markup();
  const button = html.match(/<button\b[^>]*>([\s\S]*?)<\/button>/);
  expect(button).not.toBeNull();
  expect(button?.[0]).not.toContain('aria-label=');
  expect(button?.[1]).toContain('aria-hidden="true"');
  expect(button?.[1]).toContain('class="sr-only"');
  expect(button?.[1]).toContain('Equation: a^2 + b^2 = c^2');
});
