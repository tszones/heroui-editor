import {
  $getNodeByKey,
  $getRoot,
  $getState,
  $isElementNode,
  $setState,
  createState,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { type FootnoteLook, isFootnoteLook } from './footnote-look.ts';
import { $footnoteNumberOf, type FootnoteNode } from './footnote-node.tsx';

export const footnoteLookState = createState('footnoteLook', {
  parse: (value): FootnoteLook => (isFootnoteLook(value) ? value : 'end'),
});

/** The editor's footnote layout, saved on the root node. */
export function $getFootnoteLook(): FootnoteLook {
  return $getState($getRoot(), footnoteLookState);
}

export function $setFootnoteLook(look: FootnoteLook): void {
  $setState($getRoot(), footnoteLookState, look);
}

export function setFootnoteLook(
  editor: LexicalEditor,
  look: FootnoteLook
): void {
  if (!editor.isEditable() || !isFootnoteLook(look)) return;
  editor.update(
    () => {
      $setFootnoteLook(look);
    },
    { discrete: true, tag: 'footnote-look' }
  );
}

export interface DocumentFootnote {
  key: string;
  node: LexicalNode;
  number: number;
  note: string;
}

const noteOf = (node: LexicalNode): string =>
  node.getType() === 'footnote' ? (node as FootnoteNode).getNote() : '';

/** Every footnote in a document, in reading order. */
export function $footnotesOf(root: {
  getChildren(): LexicalNode[];
}): DocumentFootnote[] {
  const found: DocumentFootnote[] = [];
  const visit = (node: LexicalNode) => {
    if (node.getType() === 'footnote') {
      found.push({
        key: node.getKey(),
        node,
        number: found.length + 1,
        note: noteOf(node),
      });
    } else if ($isElementNode(node)) node.getChildren().forEach(visit);
  };
  root.getChildren().forEach(visit);
  return found;
}

/** Every footnote in the document, in order. */
export const $documentFootnotes = () => $footnotesOf($getRoot());

/** The saved note on a node key, or null when it is gone. */
export function footnoteNoteAt(
  editor: LexicalEditor,
  key: string
): string | null {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    return node?.getType() === 'footnote' ? noteOf(node) : null;
  });
}

export { $footnoteNumberOf };
