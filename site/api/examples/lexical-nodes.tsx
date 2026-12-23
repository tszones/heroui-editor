import { herouiEditorExtension } from 'heroui-editor';
import {
  $create,
  $createCodeNode,
  $createHeadingNode,
  $createListItemNode,
  $createListNode,
  $createQuoteNode,
  $createTextNode,
  $getRoot,
  $getState,
  $isCodeNode,
  $isHeadingNode,
  $isListItemNode,
  $isListNode,
  $isQuoteNode,
  $setState,
  ContentEditable,
  createState,
  defineExtension,
  LexicalExtensionComposer,
  ParagraphNode,
  TextNode,
} from 'heroui-editor/runtime';
import { editor } from './your-app.ts';

// #region $createHeadingNode $createQuoteNode $createListNode $createListItemNode $createCodeNode
export function $startNotes() {
  const item = $createListItemNode().append($createTextNode('Book a room'));
  $getRoot().append(
    $createHeadingNode('h2').append($createTextNode('Meeting notes')),
    $createQuoteNode().append($createTextNode('Keep it short.')),
    $createListNode('bullet').append(item),
    $createCodeNode('ts').append($createTextNode('const seats = 8;'))
  );
}
// #endregion

// #region $isHeadingNode $isQuoteNode $isListNode $isListItemNode $isCodeNode
export const countBlocks = () =>
  editor.read(() => {
    const blocks = $getRoot().getChildren();
    return {
      headings: blocks.filter($isHeadingNode).length,
      quotes: blocks.filter($isQuoteNode).length,
      items: blocks
        .filter($isListNode)
        .flatMap((list) => list.getChildren().filter($isListItemNode)).length,
      code: blocks.filter($isCodeNode).length,
    };
  });
// #endregion

// #region defineExtension LexicalExtensionComposer ContentEditable
const notes = defineExtension({
  name: 'acme/notes',
  dependencies: [herouiEditorExtension],
});
export const ownLayout = (
  <LexicalExtensionComposer extension={notes} contentEditable={null}>
    <ContentEditable aria-label="Notes" />
  </LexicalExtensionComposer>
);
// #endregion

// #region TextNode createState $getState $setState $create
const price = createState('price', { parse: Number });

export class PriceNode extends TextNode {
  static getType() {
    return 'price';
  }
  static clone(node: PriceNode) {
    return new PriceNode(node.__text, node.__key);
  }
  static importJSON(json: ReturnType<TextNode['exportJSON']>) {
    return $create(PriceNode).updateFromJSON(json);
  }
}

export const $setPrice = (node: PriceNode, value: number) =>
  $setState(node, price, value).setTextContent(`$${value}`);
export const $getPrice = (node: PriceNode) => $getState(node, price);
// #endregion

// #region ParagraphNode
export const countParagraphs = () =>
  editor.read(
    () =>
      $getRoot()
        .getChildren()
        .filter((node) => node instanceof ParagraphNode).length
  );
// #endregion
