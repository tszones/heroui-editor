import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { $getRoot, createEditor } from 'lexical';
import { codeLanguageLabel, codeLanguages } from '../src/code-block.ts';
import { exportMarkdown } from '../src/document-io.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import {
  diagramErrorMessage,
  isMermaidLanguage,
  mermaidLanguage,
} from '../src/mermaid-diagram.ts';

function codeEditor() {
  return createEditor({
    nodes: [CodeNode],
    onError: (error) => {
      throw error;
    },
  });
}

describe('Mermaid code block language', () => {
  test('the language menu offers Mermaid and labels it', () => {
    expect(codeLanguages.some(({ value }) => value === mermaidLanguage)).toBe(
      true
    );
    expect(codeLanguageLabel(mermaidLanguage)).toBe('Mermaid');
    expect(isMermaidLanguage(mermaidLanguage)).toBe(true);
    expect(isMermaidLanguage('Mermaid')).toBe(false);
    expect(isMermaidLanguage(null)).toBe(false);
  });

  test('a mermaid fence round-trips through Markdown as a mermaid block', () => {
    const editor = codeEditor();
    const source = '```mermaid\nflowchart TD\n  A[Write] --> B[Render]\n```';

    editor.update(
      () => $convertFromMarkdownString(source, markdownTransformers),
      { discrete: true }
    );
    const language = editor.getEditorState().read(() => {
      const node = $getRoot().getFirstChild();
      return node && 'getLanguage' in node
        ? (node as CodeNode).getLanguage()
        : null;
    });

    expect(language).toBe('mermaid');
    expect(exportMarkdown(editor).trim()).toBe(source);
  });
});

describe('Mermaid diagram errors', () => {
  test('a parse failure reports the line, not the grammar dump', () => {
    const error = new Error(
      [
        'Parse error on line 7:',
        '...  B -->|broken| C[unterminated',
        '--------------------^',
        "Expecting 'SQE', 'PE', 'DIAMOND_STOP', got 'EOF'",
      ].join('\n')
    );

    expect(diagramErrorMessage(error)).toBe('Parse error on line 7');
  });

  test('other failures keep the message Mermaid gave', () => {
    expect(
      diagramErrorMessage(
        new Error('No diagram type detected matching given configuration')
      )
    ).toBe('No diagram type detected matching given configuration');
  });

  test('other failures stay readable and bounded', () => {
    expect(diagramErrorMessage('')).toBe('The diagram could not be rendered.');
    expect(diagramErrorMessage(new Error('x'.repeat(500))).length).toBe(160);
  });
});
