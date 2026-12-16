import { $isHeadingNode } from '@lexical/rich-text';
import { $getRoot, $isElementNode, type LexicalEditor } from 'lexical';

export interface OutlineEntry {
  key: string;
  level: 1 | 2 | 3;
  text: string;
}

/** Top-level headings in document order. Must run inside a read. */
export function $readOutline(): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  for (const node of $getRoot().getChildren()) {
    if (!$isHeadingNode(node)) continue;
    if (!$isElementNode(node)) continue;
    const tag = node.getTag();
    if (tag !== 'h1' && tag !== 'h2' && tag !== 'h3') continue;
    entries.push({
      key: node.getKey(),
      level: Number(tag[1]) as 1 | 2 | 3,
      text: node.getTextContent().trim(),
    });
  }
  return entries;
}

export function readOutline(editor: LexicalEditor): OutlineEntry[] {
  return editor.getEditorState().read($readOutline);
}

/** Moves the caret to a heading and brings it into view. */
export function jumpToHeading(editor: LexicalEditor, key: string): void {
  editor.update(
    () => {
      const node = $getRoot()
        .getChildren()
        .find((child) => child.getKey() === key);
      node?.selectStart();
    },
    { tag: 'heroui-editor:outline' }
  );
  editor.getElementByKey(key)?.scrollIntoView({ block: 'center' });
}
