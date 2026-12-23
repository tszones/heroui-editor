import { expect, test } from 'bun:test';
import { AutoLinkNode, LinkNode } from '@lexical/link';
import { ListItemNode, ListNode, registerList } from '@lexical/list';
import { HeadingNode, QuoteNode, registerRichText } from '@lexical/rich-text';
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  createEditor,
  type NodeKey,
  type SerializedEditorState,
} from 'lexical';
import {
  headingRules,
  listRules,
  registerMarkdown,
} from '../src/block-markdown.ts';
import { registerDocumentChanges } from '../src/editor-changes.ts';

for (const text of ['# Hello world', '- one', 'a **bold** word'])
  test(`the host is told what early typing became: ${text}`, async () => {
    const editor = createEditor({
      nodes: [
        HeadingNode,
        QuoteNode,
        ListNode,
        ListItemNode,
        LinkNode,
        AutoLinkNode,
      ],
      onError(error) {
        throw error;
      },
    });
    registerRichText(editor);
    registerList(editor);
    editor.update(
      () => $getRoot().clear().append($createParagraphNode()).selectEnd(),
      { discrete: true }
    );
    let told: SerializedEditorState | null = null;
    registerDocumentChanges(editor, () => (state) => {
      told = state;
    });
    const keys = new Set<NodeKey>();
    for (const key of text)
      editor.update(
        () => {
          const selection = $getSelection();
          if (!$isRangeSelection(selection)) throw new Error('No caret');
          selection.insertText(key);
          keys.add(
            selection.anchor.getNode().getTopLevelElementOrThrow().getKey()
          );
        },
        { discrete: true }
      );
    registerMarkdown(editor, [...headingRules, ...listRules], keys);
    await Bun.sleep(5);
    const shown = editor.getEditorState().toJSON();
    expect(JSON.stringify(told)).toBe(JSON.stringify(shown));
  });
