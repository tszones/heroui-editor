import { expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import { $convertFromMarkdownString } from '@lexical/markdown';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  type LexicalEditor,
} from 'lexical';
import { exportMarkdown } from '../src/document-io.ts';
import { markdownTransformers } from '../src/markdown-transformers.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from '../src/suggestion-nodes.tsx';
import { proposeDiff } from '../src/suggestion-propose.ts';
import {
  acceptAllSuggestions,
  getPendingSuggestions,
  rejectAllSuggestions,
} from '../src/suggestion-resolve.ts';

const launchNotes = [
  '## Launch notes',
  '',
  'The draft is ready for review.',
  '',
  '- Draft the changelog',
  '- Share the draft',
  '',
  'Publish on Friday.',
].join('\n');

const launchFinal = [
  '## Launch notes',
  '',
  'The final copy is ready.',
  '',
  '- Draft the changelog',
  '- Share the final copy',
  '- Announce the release',
  '',
  '### Publish on Friday',
].join('\n');

function setup() {
  const editor = createEditor({
    nodes: [
      SuggestionMarkNode,
      SuggestionBlockNode,
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
    ],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot().clear();
    },
    { discrete: true }
  );
  return editor;
}

function seedLaunchNotes(editor: LexicalEditor) {
  editor.update(
    () => {
      $convertFromMarkdownString(launchNotes, markdownTransformers);
    },
    { discrete: true }
  );
}

function suggestLaunchNotes(editor: LexicalEditor) {
  return proposeDiff(editor, {
    idPrefix: 'ai',
    edits: [
      { type: 'replace', targetText: 'draft', text: 'final copy' },
      { type: 'delete', targetText: ' for review' },
      {
        type: 'replaceBlock',
        targetText: 'Publish on Friday.',
        text: 'Publish on Friday',
        blockType: 'h3',
      },
      {
        type: 'insertBlock',
        afterText: 'Share the draft',
        text: 'Announce the release',
        blockType: 'bullet',
      },
      {
        type: 'replace',
        targetText: 'Share the draft',
        text: 'Share the final copy',
      },
    ],
  });
}

test('pending list insert exports as one continuous markdown list', () => {
  const editor = setup();
  seedLaunchNotes(editor);
  expect(exportMarkdown(editor)).toBe(launchNotes);
  expect(suggestLaunchNotes(editor)).toHaveLength(5);

  const pending = exportMarkdown(editor);
  expect(pending).toBe(launchFinal);
  expect(pending).not.toContain('- Share the final copy\n\n- Announce');
  expect(pending).not.toContain('heroui-suggestion');
  expect(pending).not.toContain('for review');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toBe(launchNotes);

  expect(acceptAllSuggestions(editor)).toBe(5);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe(pending);
});

test('rejecting a pending list insert keeps the original continuous list', () => {
  const editor = setup();
  seedLaunchNotes(editor);
  suggestLaunchNotes(editor);
  expect(rejectAllSuggestions(editor)).toBe(5);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe(launchNotes);
});

test('pending list insert does not join a list past a paragraph', () => {
  const editor = setup();
  editor.update(
    () => {
      const first = $createListNode('number');
      first.append(
        $createListItemNode().append($createTextNode('one')),
        $createListItemNode().append($createTextNode('two'))
      );
      const second = $createListNode('bullet');
      second.append($createListItemNode().append($createTextNode('later')));
      $getRoot().append(
        first,
        $createParagraphNode().append($createTextNode('Gap')),
        second
      );
    },
    { discrete: true }
  );
  proposeDiff(editor, {
    idPrefix: 'keep-apart',
    edits: [
      {
        type: 'insertBlock',
        afterText: 'two',
        text: 'three',
        blockType: 'number',
      },
      { type: 'replace', targetText: 'Gap', text: 'Space' },
    ],
  });

  const pending = [
    '1. one',
    '2. two',
    '3. three',
    '',
    'Space',
    '',
    '- later',
  ].join('\n');
  expect(exportMarkdown(editor)).toBe(pending);
  expect(exportMarkdown(editor)).not.toContain('three\n\n4. ');
  expect(acceptAllSuggestions(editor)).toBe(2);
  expect(exportMarkdown(editor)).toBe(pending);
});
