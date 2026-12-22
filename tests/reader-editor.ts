import {
  type AnyLexicalExtensionArgument,
  createEditor,
  type LexicalEditor,
  type LexicalNodeConfig,
  type SerializedEditorState,
} from 'lexical';
import { herouiEditorExtension } from '../src/editor.tsx';

function collectNodes(
  argument: AnyLexicalExtensionArgument,
  found: Set<LexicalNodeConfig>
) {
  const extension = Array.isArray(argument) ? argument[0] : argument;
  const { nodes, dependencies = [] } = extension;
  for (const node of (typeof nodes === 'function' ? nodes() : nodes) ?? [])
    found.add(node);
  for (const dependency of dependencies) collectNodes(dependency, found);
}

/** Every node the real editor registers. */
export function extensionNodes(): LexicalNodeConfig[] {
  const nodes = new Set<LexicalNodeConfig>();
  collectNodes(herouiEditorExtension, nodes);
  return [...nodes];
}

/** An editor without a page, holding every node the real one registers. */
export function fullEditor(state?: SerializedEditorState): LexicalEditor {
  const editor = createEditor({
    nodes: extensionNodes(),
    onError: (error) => {
      throw error;
    },
  });
  if (state) editor.setEditorState(editor.parseEditorState(state));
  return editor;
}
