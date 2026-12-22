import {
  $createTextNode,
  $getRoot,
  $getSelection,
  $getState,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setState,
  createState,
  type LexicalNode,
  type TextNode,
} from 'lexical';

const mentionId = createState('mentionId', {
  parse: (value) => (typeof value === 'string' ? value : ''),
});

/** Read the application identifier from a mention, independent of its display name. */
export function $getMentionId(node: TextNode) {
  return $getState(node, mentionId) || null;
}

/** Makes the text one piece that carries an identifier, followed by a space. */
export function $markMention(node: TextNode, id: string): void {
  $setState(node, mentionId, id);
  node.setMode('token');
  const space = $createTextNode(' ')
    .setFormat(node.getFormat())
    .setStyle(node.getStyle());
  node.insertAfter(space);
  space.selectEnd();
}

export function $insertMention({ id, name }: { id: string; name: string }) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const node = $createTextNode(`@${name}`)
    .setFormat(selection.format)
    .setStyle(selection.style);
  selection.insertNodes([node]);
  $markMention(node, id);
}

/** Everybody the document mentions, once each, in reading order. */
export function $readMentions(): string[] {
  const ids = new Set<string>();
  const visit = (node: LexicalNode) => {
    if ($isElementNode(node)) node.getChildren().forEach(visit);
    else if ($isTextNode(node)) {
      const id = $getMentionId(node);
      if (id) ids.add(id);
    }
  };
  visit($getRoot());
  return [...ids];
}
