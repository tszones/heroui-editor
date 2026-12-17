import { expect, test } from 'bun:test';
import { LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import {
  $createHeadingNode,
  $createQuoteNode,
  HeadingNode,
  QuoteNode,
} from '@lexical/rich-text';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  createEditor,
  DecoratorNode,
  type LexicalEditor,
  type SerializedLexicalNode,
} from 'lexical';
import { $createRubyNode, RubyNode } from '../src/annotation-nodes.tsx';
import { exportMarkdown } from '../src/document-io.ts';
import { $createEquationNode, EquationNode } from '../src/equation-node.tsx';
import { projectExportJson } from '../src/export-projection.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from '../src/suggestion-nodes.tsx';
import { proposeDiff } from '../src/suggestion-propose.ts';
import {
  acceptSuggestion,
  getPendingSuggestions,
  rejectSuggestion,
} from '../src/suggestion-resolve.ts';

class InlineImageNode extends DecoratorNode<null> {
  static getType() {
    return 'inline-image';
  }
  static clone(node: InlineImageNode) {
    return new InlineImageNode(node.__key);
  }
  static importJSON(serialized: SerializedLexicalNode) {
    return new InlineImageNode().updateFromJSON(serialized);
  }
  isInline() {
    return true;
  }
  createDOM() {
    return document.createElement('span');
  }
  updateDOM() {
    return false;
  }
  decorate() {
    return null;
  }
  getTextContent() {
    return '';
  }
}

function setup(build: () => void): LexicalEditor {
  const editor = createEditor({
    nodes: [
      SuggestionMarkNode,
      SuggestionBlockNode,
      HeadingNode,
      QuoteNode,
      ListNode,
      ListItemNode,
      LinkNode,
      EquationNode,
      RubyNode,
      InlineImageNode,
    ],
    onError(error) {
      throw error;
    },
  });
  editor.update(
    () => {
      $getRoot().clear();
      build();
    },
    { discrete: true }
  );
  return editor;
}

function nodeTypes(editor: LexicalEditor) {
  return editor.getEditorState().read(() =>
    $getRoot()
      .getChildren()
      .map((node) => node.getType())
  );
}

test('replaceBlock projects and accepts atomically around an inline equation', () => {
  const editor = setup(() => {
    $getRoot().append(
      $createParagraphNode().append(
        $createTextNode('Area '),
        $createEquationNode('x^2', true)
      )
    );
  });
  const summaries = proposeDiff(editor, {
    edits: [
      {
        type: 'replaceBlock',
        targetText: 'Area x^2',
        text: 'New heading',
        blockType: 'h2',
      },
    ],
    idPrefix: 'eq',
  });
  expect(summaries).toHaveLength(1);
  expect(summaries[0]).toMatchObject({
    id: 'eq-1',
    oldText: 'Area x^2',
    newText: 'New heading',
    blockType: 'h2',
  });
  expect(getPendingSuggestions(editor)).toEqual(summaries);
  expect(exportMarkdown(editor)).toBe('## New heading');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toContain('Area');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toContain('x^2');
  expect(exportMarkdown(editor, { pending: 'baseline' })).not.toContain(
    'New heading'
  );
  expect(
    JSON.stringify(
      projectExportJson(editor.getEditorState().toJSON(), 'final').json
    )
  ).not.toContain('"type":"equation"');
  expect(acceptSuggestion(editor, 'eq-1')).toBe(true);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(exportMarkdown(editor)).toBe('## New heading');
  expect(nodeTypes(editor)).toEqual(['heading']);
  expect(JSON.stringify(editor.getEditorState().toJSON())).not.toContain('x^2');
});

test('deleteBlock removes a ruby-only paragraph and keeps following text', () => {
  const editor = setup(() => {
    $getRoot().append(
      $createParagraphNode().append($createRubyNode('東京', 'とうきょう')),
      $createParagraphNode().append($createTextNode('Keep'))
    );
  });
  const [summary] = proposeDiff(editor, {
    edits: [{ type: 'deleteBlock', targetText: '東京' }],
    idPrefix: 'ruby',
  });
  expect(summary).toMatchObject({ id: 'ruby-1', oldText: '東京' });
  expect(getPendingSuggestions(editor)).toMatchObject([
    { id: 'ruby-1', oldText: '東京', scope: 'block' },
  ]);
  expect(exportMarkdown(editor)).toBe('Keep');
  expect(exportMarkdown(editor, { pending: 'baseline' })).toContain('東京');
  expect(acceptSuggestion(editor, 'ruby-1')).toBe(true);
  expect(nodeTypes(editor)).toEqual(['paragraph']);
  expect(exportMarkdown(editor)).toBe('Keep');
  expect(JSON.stringify(editor.getEditorState().toJSON())).not.toContain(
    'とうきょう'
  );
});

test('deleteBlock removes an inline image decorator instead of orphaning it', () => {
  const editor = setup(() => {
    $getRoot().append(
      $createParagraphNode().append(
        $createTextNode('Caption '),
        new InlineImageNode()
      ),
      $createParagraphNode().append($createTextNode('Keep'))
    );
  });
  const [summary] = proposeDiff(editor, {
    edits: [{ type: 'deleteBlock', targetText: 'Caption ' }],
    idPrefix: 'img',
  });
  expect(summary).toMatchObject({ id: 'img-1' });
  expect(exportMarkdown(editor)).toBe('Keep');
  expect(acceptSuggestion(editor, 'img-1')).toBe(true);
  expect(nodeTypes(editor)).toEqual(['paragraph']);
  expect(JSON.stringify(editor.getEditorState().toJSON())).not.toContain(
    'inline-image'
  );
});

test('rejecting a decorated replace restores the equation and original text', () => {
  const editor = setup(() => {
    $getRoot().append(
      $createParagraphNode().append(
        $createTextNode('Area '),
        $createEquationNode('x^2', true)
      )
    );
  });
  const [summary] = proposeDiff(editor, {
    edits: [
      {
        type: 'replaceBlock',
        targetText: 'Area x^2',
        text: 'Replacement',
        blockType: 'h2',
      },
    ],
    idPrefix: 'reject',
  });
  expect(summary?.oldText).toBe('Area x^2');
  expect(rejectSuggestion(editor, 'reject-1')).toBe(true);
  expect(getPendingSuggestions(editor)).toEqual([]);
  expect(nodeTypes(editor)).toEqual(['paragraph']);
  const json = JSON.stringify(editor.getEditorState().toJSON());
  expect(json).toContain('"type":"equation"');
  expect(json).toContain('Area ');
  expect(exportMarkdown(editor)).toContain('x^2');
  expect(exportMarkdown(editor)).not.toContain('Replacement');
});

test('list item block replacement replaces the item atomically', () => {
  const editor = setup(() => {
    const list = $createListNode('bullet');
    const item = $createListItemNode();
    item.append($createTextNode('Old '), $createRubyNode('語', 'ご'));
    list.append(item);
    $getRoot().append(list);
  });
  const [summary] = proposeDiff(editor, {
    edits: [
      {
        type: 'replaceBlock',
        targetText: 'Old 語',
        text: 'New',
        blockType: 'paragraph',
      },
    ],
    idPrefix: 'list',
  });
  expect(summary?.oldText).toBe('Old 語');
  expect(exportMarkdown(editor)).toBe('New');
  expect(acceptSuggestion(editor, 'list-1')).toBe(true);
  expect(exportMarkdown(editor)).toBe('New');
  expect(JSON.stringify(editor.getEditorState().toJSON())).not.toContain(
    '"type":"list"'
  );
});
