import { $isHeadingNode } from '@lexical/rich-text';
import { $getRoot, type EditorState, type LexicalEditor } from 'lexical';

export interface OutlineEntry {
  key: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

/** Top-level headings in document order. Must run inside a read. */
export function $readOutline(): OutlineEntry[] {
  const entries: OutlineEntry[] = [];
  for (const node of $getRoot().getChildren()) {
    if (!$isHeadingNode(node)) continue;
    const tag = node.getTag();
    entries.push({
      key: node.getKey(),
      level: Number(tag[1]) as OutlineEntry['level'],
      text: node.getTextContent().trim(),
    });
  }
  return entries;
}

const outlines = new WeakMap<EditorState, OutlineEntry[]>();

/** A state never changes, so its headings are collected only once. */
export function readOutline(editor: LexicalEditor): OutlineEntry[] {
  const state = editor.getEditorState();
  let entries = outlines.get(state);
  if (!entries) {
    entries = state.read($readOutline);
    outlines.set(state, entries);
  }
  return entries;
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
