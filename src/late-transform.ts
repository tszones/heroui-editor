import type { Klass, LexicalEditor, LexicalNode } from 'lexical';

/**
 * A rule for edits from now on. `registerNodeTransform` would also run it on
 * the document that is open, and the host would hear of a change nobody made.
 */
export function registerLateTransform<T extends LexicalNode>(
  editor: LexicalEditor,
  klass: Klass<T>,
  $change: (node: T) => void
): () => void {
  const rule = $change as (node: LexicalNode) => void;
  const node = editor._nodes.get(klass.getType());
  node?.transforms.add(rule);
  return () => void node?.transforms.delete(rule);
}
