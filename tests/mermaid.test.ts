import { describe, expect, test } from 'bun:test';
import { CodeNode } from '@lexical/code';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { $getRoot, createEditor } from 'lexical';
import { codeLanguageLabel, codeLanguages } from '../src/code-block.ts';
import { exportMarkdown } from '../src/document-io.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import { isMermaidColor } from '../src/mermaid-color.ts';
import {
  diagramConfig,
  diagramErrorMessage,
  diagramThemeVariables,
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

describe('Mermaid theme colors', () => {
  test('rejects CSS variables and color spaces Mermaid cannot parse', () => {
    expect(isMermaidColor('var(--surface-secondary)')).toBe(false);
    expect(isMermaidColor('lab(94.47% 0.129 -0.473)')).toBe(false);
    expect(isMermaidColor('oklch(0.95 0.01 255)')).toBe(false);
  });

  test('accepts hex, rgb and hsl colors Mermaid can parse', () => {
    expect(isMermaidColor(['#', 'aabbcc'].join(''))).toBe(true);
    expect(isMermaidColor(['#', 'aabbccdd'].join(''))).toBe(true);
    expect(isMermaidColor(['rgb', '(239, 239, 240)'].join(''))).toBe(true);
    expect(isMermaidColor(['hsl', '(220 10% 95%)'].join(''))).toBe(true);
  });

  test('omits an unparsed edge label surface instead of leaking var()', () => {
    expect(diagramThemeVariables('Inter', null)).toEqual({
      fontFamily: 'Inter',
      fontSize: '13px',
    });
    expect(diagramThemeVariables('Inter', 'var(--surface-secondary)')).toEqual({
      fontFamily: 'Inter',
      fontSize: '13px',
    });
  });

  test('passes a resolved surface color to Mermaid', () => {
    const resolved = ['#', 'efeff0'].join('');
    expect(diagramThemeVariables('Inter', resolved)).toEqual({
      fontFamily: 'Inter',
      fontSize: '13px',
      edgeLabelBackground: resolved,
    });
  });
});

test('a diagram can pick a theme but not add its own stylesheet', async () => {
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize(diagramConfig('light', 'Inter', null));
  const css = '.node rect { fill: red }';
  for (const source of [
    `%%{init: ${JSON.stringify({ theme: 'forest', themeCSS: css })}}%%\ngraph TD\nA-->B`,
    `---\nconfig:\n  theme: forest\n  themeCSS: "${css}"\n---\ngraph TD\nA-->B`,
  ]) {
    await mermaid.parse(source);
    const config = mermaid.mermaidAPI.getConfig();
    expect(config.theme).toBe('forest');
    expect(config.themeCSS).toBeUndefined();
    expect(config.securityLevel).toBe('strict');
  }
});
