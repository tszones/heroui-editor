import type { LexicalEditor, LexicalNode, NodeKey } from 'lexical';
import { hasBlockLimits } from './block-access.ts';
import { isOpening } from './node-before.ts';

/**
 * Remembers what was added before the rules about allowed blocks arrived, and
 * asks for them at once. A document that is opened adds nothing.
 */
export function watchEarlyBlocks(editor: LexicalEditor, ask: () => void) {
  const added = new Set<NodeKey>();
  if (!hasBlockLimits(editor)) return { added, stop: () => {} };
  const note = (node: LexicalNode) => {
    if (isOpening(editor)) return;
    if (editor.getEditorState()._nodeMap.has(node.getKey())) return;
    added.add(node.getKey());
    ask();
  };
  const kinds = [...editor._nodes.values()];
  for (const { transforms } of kinds) transforms.add(note);
  const stop = () => {
    for (const { transforms } of kinds) transforms.delete(note);
  };
  return { added, stop };
}
