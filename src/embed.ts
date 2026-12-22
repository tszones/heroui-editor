import type { MultilineElementTransformer } from '@lexical/markdown';
import {
  $addUpdateTag,
  $getEditor,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  COMMAND_PRIORITY_HIGH,
  type LexicalEditor,
  PASTE_COMMAND,
  PASTE_TAG,
} from 'lexical';
import { $createEmbedNode, EmbedNode } from './embed-node.tsx';
import { parseEmbed } from './embed-url.ts';
import { $insertDocumentBlock } from './insert-document-block.ts';
import { pastedWebUrl } from './link-paste.ts';

/** Leave selected words, list items, table cells and paragraphs with prose to link paste. */
export function $pasteEmbed(editor: LexicalEditor, url: string) {
  const selection = $getSelection();
  if (
    !editor.isEditable() ||
    !$isRangeSelection(selection) ||
    !selection.isCollapsed() ||
    selection.hasFormat('code')
  )
    return false;
  const paragraph = selection.anchor.getNode();
  if (
    !$isParagraphNode(paragraph) ||
    !paragraph.isEmpty() ||
    !$isRootNode(paragraph.getParent())
  )
    return false;
  const source = parseEmbed(url);
  if (!source) return false;
  $insertDocumentBlock($createEmbedNode(source.url));
  $addUpdateTag(PASTE_TAG);
  return true;
}

export function registerEmbedPaste(editor: LexicalEditor) {
  return editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      const url = pastedWebUrl(event);
      if (!url || !$pasteEmbed(editor, url)) return false;
      event.preventDefault();
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
}

/** Import only explicitly marked, standalone links. Plain Markdown links stay links. */
export const embedTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [],
  regExpStart: /^\[Embed (?:YouTube|Figma|X)\]\((https:\/\/[^\s)]+)\)\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    const source = parseEmbed(startMatch[1]);
    if (!source || !$getEditor().hasNodes([EmbedNode])) return null;
    rootNode.append($createEmbedNode(source.url));
    return [true, startLineIndex];
  },
  export(node) {
    if (!(node instanceof EmbedNode)) return null;
    const source = parseEmbed(node.getTextContent());
    return source
      ? '[Embed ' + source.provider + '](' + source.url + ')'
      : null;
  },
};
