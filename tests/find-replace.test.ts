import { describe, expect, test } from 'bun:test';
import {
  $createCodeNode,
  $isCodeHighlightNode,
  CodeHighlightNode,
  CodeNode,
} from '@lexical/code';
import { PrismTokenizer } from '@lexical/code-prism';
import { createEmptyHistoryState, registerHistory } from '@lexical/history';
import { $createLinkNode, LinkNode } from '@lexical/link';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import { codeLanguageLabel } from '../src/code-block.ts';
import { $findText, replaceText } from '../src/find-text.ts';

type EditorNodes = NonNullable<Parameters<typeof createEditor>[0]>['nodes'];

function documentEditor(nodes: EditorNodes) {
  return createEditor({
    nodes,
    onError(error) {
      throw error;
    },
  });
}

function editorWith(text = 'start') {
  const editor = documentEditor([LinkNode, CodeNode]);
  editor.update(
    () =>
      $getRoot().append($createParagraphNode().append($createTextNode(text))),
    { discrete: true }
  );
  return editor;
}

const query = (text: string, matchCase = false) => ({ text, matchCase });

function find(editor: LexicalEditor, text: string, matchCase = false) {
  return editor.read(() => $findText(query(text, matchCase)));
}

function documentText(editor: LexicalEditor) {
  return editor.read(() => $getRoot().getTextContent());
}

function mixedEditor() {
  const editor = editorWith();
  editor.update(
    () => {
      const bold = $createTextNode('hero').toggleFormat('bold');
      const link = $createLinkNode('https://example.org').append(
        $createTextNode('hero')
      );
      $getRoot()
        .clear()
        .append(
          $createParagraphNode().append(
            $createTextNode('The '),
            bold,
            $createTextNode(' and '),
            link,
            $createTextNode(' guide')
          )
        );
    },
    { discrete: true }
  );
  return editor;
}

function seeded() {
  const editor = editorWith();
  editor.update(
    () => {
      const bold = $createTextNode('hero').toggleFormat('bold');
      $getRoot()
        .clear()
        .append(
          $createParagraphNode().append(bold, $createTextNode(' and hero'))
        );
    },
    { discrete: true }
  );
  return editor;
}

describe('find', () => {
  test('matches through formatting and links, keeping each leaf offset', () => {
    const matches = find(mixedEditor(), 'hero');
    expect(matches.map((match) => match.start)).toEqual([4, 13]);
    expect(matches[0].parts).toHaveLength(1);
    expect(matches[1].parts).toHaveLength(1);
    expect(matches[0].parts[0]).toMatchObject({ from: 0, to: 4 });
  });

  test('honours the case toggle and treats punctuation literally', () => {
    const editor = editorWith('Hero a.b axb hero');
    expect(find(editor, 'HERO')).toHaveLength(2);
    expect(find(editor, 'HERO', true)).toHaveLength(0);
    expect(find(editor, 'a.b')).toHaveLength(1);
  });

  test('stops at block and line-break boundaries', () => {
    const editor = editorWith();
    editor.update(
      () => {
        $getRoot()
          .clear()
          .append(
            $createParagraphNode().append(
              $createTextNode('hero'),
              $createLineBreakNode(),
              $createTextNode('hero')
            ),
            $createParagraphNode().append($createTextNode('hero'))
          );
      },
      { discrete: true }
    );
    expect(find(editor, 'herohero')).toHaveLength(0);
    expect(find(editor, 'hero\nhero')).toHaveLength(0);
    expect(find(editor, 'hero')).toHaveLength(3);
  });
});

describe('replace', () => {
  test('replaces one match at an offset, or all of them', () => {
    const editor = seeded();
    const matches = find(editor, 'hero');
    replaceText(editor, query('hero'), 'guide', matches[1].start);
    expect(documentText(editor)).toBe('hero and guide');
    replaceText(editor, query('hero'), 'guide', 'all');
    expect(documentText(editor)).toBe('guide and guide');
    expect(
      editor.read(() => $getRoot().getAllTextNodes()[0].hasFormat('bold'))
    ).toBe(true);
  });

  test('replacing every match is one undo step', () => {
    const { editor, dispose } = historyEditor();
    try {
      replaceText(editor, query('hero'), 'guide', 'all');
      expect(documentText(editor)).toBe('guide and guide');
      editor.dispatchCommand(UNDO_COMMAND, undefined);
      expect(documentText(editor)).toBe('hero and hero');
    } finally {
      dispose();
    }
  });

  test('redo applies the replacement again', () => {
    const { editor, dispose } = historyEditor();
    try {
      replaceText(editor, query('hero'), 'guide', 'all');
      editor.dispatchCommand(UNDO_COMMAND, undefined);
      editor.dispatchCommand(REDO_COMMAND, undefined);
      expect(documentText(editor)).toBe('guide and guide');
    } finally {
      dispose();
    }
  });
});

function historyEditor() {
  const editor = documentEditor([LinkNode, CodeNode]);
  // History must be registered before the first edit, as the editor does.
  const dispose = registerHistory(editor, createEmptyHistoryState(), 0);
  editor.update(
    () =>
      $getRoot().append(
        $createParagraphNode().append($createTextNode('hero and hero'))
      ),
    { discrete: true }
  );
  return { editor, dispose };
}

test('replace leaves the document alone when read-only or given a line break', () => {
  const editor = seeded();
  replaceText(editor, query('hero'), 'one\ntwo', 'all');
  expect(documentText(editor)).toBe('hero and hero');
  editor.setEditable(false);
  replaceText(editor, query('hero'), 'guide', 'all');
  expect(documentText(editor)).toBe('hero and hero');
});

describe('code tokenizer', () => {
  const plain = { ...PrismTokenizer, defaultLanguage: null };

  test('splits TypeScript into highlighted tokens', () => {
    const editor = documentEditor([CodeNode, CodeHighlightNode]);
    let types: string[] = [];
    editor.update(
      () => {
        const node = $createCodeNode('typescript');
        node.append($createTextNode('const answer = 42;'));
        types = plain.$tokenize(node).map((child) => child.getType());
      },
      { discrete: true }
    );
    expect(types).toContain('code-highlight');
  });

  test('a block without a language keeps tokens untyped', () => {
    const editor = documentEditor([CodeNode, CodeHighlightNode]);
    let typed: boolean[] = [];
    editor.update(
      () => {
        const node = $createCodeNode();
        node.append($createTextNode('const answer = 42;'));
        typed = plain
          .$tokenize(node)
          .map((child) =>
            $isCodeHighlightNode(child)
              ? Boolean(child.getHighlightType())
              : true
          );
      },
      { discrete: true }
    );
    expect(typed).not.toHaveLength(0);
    expect(typed.some(Boolean)).toBe(false);
  });

  test('labels known languages and their aliases', () => {
    expect(codeLanguageLabel('typescript')).toBe('TypeScript');
    expect(codeLanguageLabel('ts')).toBe('TypeScript');
    expect(codeLanguageLabel('sh')).toBe('Shell');
    expect(codeLanguageLabel(null)).toBe('Plain text');
    expect(codeLanguageLabel('brainfuck')).toBe('brainfuck');
  });
});
