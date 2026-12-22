import { describe, expect, test } from 'bun:test';
import { $createCodeNode, CodeNode } from '@lexical/code';
import { $createLinkNode, LinkNode } from '@lexical/link';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  createEditor,
} from 'lexical';
import { $menuTarget } from '../src/block-context-menu.tsx';
import { runBlockAction } from '../src/block-run.ts';
import {
  $readDocumentStats,
  characterLimit,
  measureText,
} from '../src/document-stats.ts';
import {
  $acceptSuggestion,
  $getMentionId,
  $suggestionMatch,
  suggest,
} from '../src/suggestions.ts';
import {
  $overflowMatches,
  $writingPatterns,
} from '../src/writing-highlights.ts';

function setup() {
  return createEditor({
    nodes: [LinkNode, CodeNode],
    onError(error) {
      throw error;
    },
  });
}

describe('writing highlights', () => {
  test('counts graphemes, ignores line breaks and never splits a family or accent', () => {
    expect(characterLimit(0)).toBe(0);
    for (const limit of [-1, NaN, 1.5, Infinity])
      expect(characterLimit(limit)).toBeUndefined();
    const family = '👩‍👧‍👦';
    expect(measureText('abc', 0)).toEqual({ characters: 3, cutoff: 0 });
    expect(measureText('中\n' + family + 'e\u0301', 2)).toEqual({
      characters: 3,
      cutoff: 2 + family.length,
    });
    const editor = setup();
    editor.update(
      () => {
        const last = $createTextNode('\u0301尾').toggleFormat('bold');
        $getRoot().append(
          $createParagraphNode().append($createTextNode(family)),
          $createParagraphNode().append($createTextNode('e'), last)
        );
        expect($readDocumentStats().characters).toBe(3);
        expect($overflowMatches(2)[0].parts).toEqual([
          { key: last.getKey(), from: 1, to: 2 },
        ]);
        expect($overflowMatches(3)).toEqual([]);
      },
      { discrete: true }
    );
  });

  test('matches across marks, skips code, links, checkboxes and Markdown links, and leaves source alone', () => {
    const editor = setup();
    editor.update(
      () => {
        $getRoot().append(
          $createParagraphNode().append(
            $createTextNode('#发布 [re'),
            $createTextNode('viewer] #one').toggleFormat('bold'),
            $createTextNode(
              ' [] [ ] [x] [text](link) ![alt](link) https://example.org/#topic'
            ),
            $createTextNode('#ignore [code]').toggleFormat('code'),
            $createLinkNode('https://example.org').append(
              $createTextNode('#link [name]')
            )
          ),
          $createCodeNode().append($createTextNode('#code [name]'))
        );
        const before = $getRoot().getTextContent();
        const { topics, placeholders } = $writingPatterns();
        expect(topics).toHaveLength(2);
        expect(placeholders).toHaveLength(1);
        expect(placeholders[0].parts).toHaveLength(2);
        expect($getRoot().getTextContent()).toBe(before);
      },
      { discrete: true }
    );
  });
});

const sources = {
  emoji: true,
  mentions: [
    { id: 'one', name: 'Mina' },
    { id: 'two', name: 'Mina' },
  ],
  completions: ['Reply', 'Review'],
};

describe('suggestions', () => {
  test('filters all three sources, respects opt-out and does not capture email or code', () => {
    expect(suggest(':wave', sources)[0].text).toBe('👋');
    expect(suggest('rev', sources)[0].text).toBe('Review');
    expect(suggest('@Mi', sources)).toHaveLength(2);
    expect(suggest(':wave', {})).toEqual([]);
    const editor = setup();
    editor.update(
      () => {
        const text = $createTextNode('send @mi');
        $getRoot().append($createParagraphNode().append(text));
        text.selectEnd();
        expect($suggestionMatch('send @mi', sources)?.leadOffset).toBe(5);
        expect($suggestionMatch('name@mi', sources)).toBeNull();
        expect($suggestionMatch('https:', sources)).toBeNull();
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.toggleFormat('code');
        expect($suggestionMatch(':wave', sources)).toBeNull();
      },
      { discrete: true }
    );
  });
  test('persists mention identity and keeps following text outside the token', () => {
    const editor = setup();
    editor.update(
      () => {
        const text = $createTextNode('@mi').toggleFormat('bold');
        $getRoot().append($createParagraphNode().append(text));
        $acceptSuggestion(text, suggest('@mi', sources)[1]);
        const selection = $getSelection();
        if ($isRangeSelection(selection)) selection.insertText('please review');
      },
      { discrete: true }
    );
    const restored = setup();
    restored.setEditorState(
      restored.parseEditorState(JSON.stringify(editor.getEditorState()))
    );
    restored.read(() => {
      const node = $getRoot().getFirstDescendant();
      if (!$isTextNode(node)) throw new Error('Missing token');
      expect($getMentionId(node)).toBe('two');
      expect(node.isToken()).toBe(true);
      expect(node.hasFormat('bold')).toBe(true);
      expect($getRoot().getTextContent()).toBe('@Mina please review');
    });
  });
});

test('right-click actions use the target, preserve linked text, copy descendants, and keep the last line editable', async () => {
  const editor = setup();
  editor.update(
    () => {
      $getRoot()
        .append(
          $createParagraphNode().append(
            $createLinkNode('https://example.org').append(
              $createTextNode('Docs')
            )
          ),
          $createParagraphNode().append($createTextNode('End'))
        )
        .selectEnd();
    },
    { discrete: true }
  );
  const target = () =>
    editor.read(() => $menuTarget($getRoot().getFirstDescendant()));
  const original = target();
  if (!original) throw new Error('Missing target');
  expect(original.link).toBeDefined();
  runBlockAction(editor, original, 'removeLink');
  await Promise.resolve();
  expect(target()?.link).toBeUndefined();
  runBlockAction(editor, original, 'duplicate');
  await Promise.resolve();
  expect(editor.read(() => $getRoot().getTextContent())).toBe(
    'Docs\n\nDocs\n\nEnd'
  );
  for (let i = 0; i < 3; i++) {
    const block = target();
    if (!block) throw new Error('Missing block');
    runBlockAction(editor, block, 'delete');
    await Promise.resolve();
  }
  expect(editor.read(() => $getRoot().getFirstChild()?.getType())).toBe(
    'paragraph'
  );
  editor.setEditable(false);
  const empty = editor.read(() => $menuTarget($getRoot().getFirstChild()));
  if (empty) runBlockAction(editor, empty, 'duplicate');
  await Promise.resolve();
  expect(editor.read(() => $getRoot().getChildrenSize())).toBe(1);
});
