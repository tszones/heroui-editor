import { describe, expect, test } from 'bun:test';
import { $toggleLink, LinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $createParagraphNode,
  $createRangeSelection,
  $createTextNode,
  $getRoot,
  $getSelection,
  $setSelection,
  COMMAND_PRIORITY_EDITOR,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { setBlockAlignment } from '../src/block-align.ts';
import { indentBlock, outdentBlock } from '../src/block-format.ts';
import { exportMarkdown, importMarkdown } from '../src/document-io.ts';
import {
  insertHorizontalRule,
  registerHorizontalRule,
} from '../src/horizontal-rule.ts';
import { $insertDivider } from '../src/horizontal-rule-insert.ts';
import { normalizeUrl, setLink } from '../src/link-url.ts';

function setup(source = 'Click me'): LexicalEditor {
  const editor = createEditor({
    nodes: [LinkNode, HorizontalRuleNode],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      const text = $createTextNode(source);
      $getRoot().clear().append($createParagraphNode().append(text));
      text.select(0, source.length);
    },
    { discrete: true }
  );
  registerHorizontalRule(editor, $insertDivider);
  editor.registerCommand(
    TOGGLE_LINK_COMMAND,
    (payload) => {
      $toggleLink(typeof payload === 'string' ? payload : null);
      return true;
    },
    COMMAND_PRIORITY_EDITOR
  );
  return editor;
}

function json(editor: LexicalEditor) {
  return JSON.stringify(editor.getEditorState().toJSON());
}

function blockTypes(editor: LexicalEditor) {
  return editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );
}

describe('URL policy', () => {
  test('normalizeUrl rejects dangerous schemes, controls and ambiguity', () => {
    for (const value of [
      '',
      '   ',
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'blob:https://example.com/id',
      'ftp://example.com/file',
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'java\u0000script:alert(1)',
      'https://example.com/\u0007',
      '//evil.example/path',
      '/\\evil.example/path',
      'mailto:',
      'tel:',
    ]) {
      expect(normalizeUrl(value)).toBe('');
    }
  });

  test('normalizeUrl keeps allowed schemes and site-relative links', () => {
    for (const value of [
      'https://example.com/a?b=1#c',
      'http://example.com',
      'mailto:hi@example.com',
      'tel:+8613800000000',
      'sms:12345',
      '/docs/getting-started',
      '#details',
    ]) {
      expect(normalizeUrl(value)).toBe(value);
    }
    expect(normalizeUrl(' heroui.com ')).toBe('https://heroui.com');
  });

  test('setLink ignores unsafe or invalid input without mutating the editor', () => {
    const editor = setup();
    const before = json(editor);
    for (const url of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'java\tscript:alert(1)',
      '   ',
    ]) {
      setLink(editor, url);
      expect(json(editor)).toBe(before);
      expect(exportMarkdown(editor)).toBe('Click me');
    }
  });

  test('setLink applies a safe URL and still removes links with null', () => {
    const editor = setup();
    editor.update(
      () => {
        const selection = $getSelection();
        if (selection) $setSelection(selection.clone());
        setLink(editor, 'https://example.com/docs');
      },
      { discrete: true }
    );
    expect(exportMarkdown(editor)).toBe('[Click me](https://example.com/docs)');
    editor.update(
      () => {
        const selection = $getSelection();
        if (selection) $setSelection(selection.clone());
        setLink(editor, null);
      },
      { discrete: true }
    );
    expect(exportMarkdown(editor)).toBe('Click me');
  });
});

describe('import and export link sanitization', () => {
  test('dangerous Markdown links become plain text and safe links round-trip', () => {
    for (const [source, exported] of [
      ['[click](javascript:alert(1))', 'click'],
      ['[data](data:text/html,<script>alert(1)</script>)', 'data'],
      ['[file](file:///tmp/x)', 'file'],
    ] as const) {
      const editor = setup('Old');
      importMarkdown(editor, source);
      expect(exportMarkdown(editor)).toBe(exported);
    }
    const safe = setup('Old');
    importMarkdown(
      safe,
      '[docs](https://example.com) [rel](/docs) [mail](mailto:a@b.com)'
    );
    expect(exportMarkdown(safe)).toBe(
      '[docs](https://example.com) [rel](/docs) [mail](mailto:a@b.com)'
    );
  });

  test('export sanitizes dangerous LinkNodes already stored in the document', () => {
    const editor = setup('Old');
    editor.update(
      () => {
        const link = new LinkNode('javascript:alert(1)');
        link.append($createTextNode('click'));
        $getRoot().clear().append($createParagraphNode().append(link));
      },
      { discrete: true }
    );
    expect(exportMarkdown(editor)).toBe('click');
    expect(exportMarkdown(editor)).not.toContain('javascript');
  });
});

describe('read-only editor guards', () => {
  test('horizontal rule, alignment, indent and link APIs leave read-only docs alone', () => {
    const editor = setup();
    // Add a second paragraph so outdent/indent can have a target if unguarded.
    editor.update(
      () => {
        const selection = $createRangeSelection();
        const text = $getRoot().getAllTextNodes()[0];
        selection.anchor.set(text.getKey(), 0, 'text');
        selection.focus.set(text.getKey(), text.getTextContentSize(), 'text');
        $setSelection(selection);
      },
      { discrete: true }
    );
    editor.setEditable(false);
    const before = json(editor);
    insertHorizontalRule(editor);
    setBlockAlignment(editor, 'center');
    indentBlock(editor);
    outdentBlock(editor);
    setLink(editor, 'https://example.com');
    expect(json(editor)).toBe(before);
    expect(blockTypes(editor)).toEqual(['paragraph']);
    expect(exportMarkdown(editor)).toBe('Click me');
  });

  test('editable editor still inserts a horizontal rule', async () => {
    const editor = setup();
    insertHorizontalRule(editor);
    await Promise.resolve();
    expect(blockTypes(editor)).toContain('horizontalrule');
  });
});
