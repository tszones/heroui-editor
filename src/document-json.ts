import {
  $exportNodeJSON,
  $getNodeByKey,
  $getRoot,
  $getSlot,
  $getSlotNames,
  $isElementNode,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedEditorState,
  type SerializedLexicalNode,
} from 'lexical';
import { quickExports } from './editor-changes.ts';

type Json = SerializedLexicalNode & {
  children?: Json[];
  $slots?: Record<string, Json>;
};

/** A table row as it was exported, with all nodes that are in it. */
interface Row {
  nodes: LexicalNode[];
  json: Json;
}

/** These write their own fields and nothing they look up elsewhere. */
const plain = new Set([
  'tablerow',
  'tablecell',
  'paragraph',
  'text',
  'linebreak',
]);

/**
 * Whether the state that is read has this very object. A node is copied before
 * it changes, so the same object has the same content and the same neighbors.
 */
export const $isUnchanged = (node: LexicalNode): boolean =>
  $getNodeByKey(node.getKey()) === node;

function $nodesIn(node: LexicalNode): LexicalNode[] {
  if (!$isElementNode(node)) return [node];
  return [node, ...node.getChildren().flatMap($nodesIn)];
}

const isFlat = ({ children, ...own }: Json): boolean =>
  Object.values(own).every((value) => typeof value !== 'object' || !value) &&
  (children ?? []).every(isFlat);

function copy(json: Json): Json {
  const { children } = json;
  return children ? { ...json, children: children.map(copy) } : { ...json };
}

function $exportNode(
  node: LexicalNode,
  exportChild: (child: LexicalNode) => Json
): Json {
  const json = $exportNodeJSON(node) as Json;
  if ($isElementNode(node)) json.children = node.getChildren().map(exportChild);
  const slots: [string, Json][] = $getSlotNames(node).flatMap((name) => {
    const slot = $getSlot(node, name);
    return slot ? [[name, exportChild(slot)]] : [];
  });
  if (slots.length > 0) json.$slots = Object.fromEntries(slots);
  return json;
}

const known = new WeakMap<LexicalEditor, ReadonlyMap<NodeKey, Row>>();

/**
 * Writes what `editorState.toJSON()` writes. This runs on every key, so rows of
 * a table that are still the same are copied from the last time.
 */
export function exportDocument(
  editor: LexicalEditor,
  editorState: EditorState
): SerializedEditorState {
  const before = known.get(editor);
  const rows = new Map<NodeKey, Row>();
  const $export = (node: LexicalNode): Json => {
    if (node.getType() !== 'tablerow') return $exportNode(node, $export);
    const key = node.getKey();
    const old = before?.get(key);
    if (old?.nodes.every($isUnchanged)) {
      rows.set(key, old);
      return copy(old.json);
    }
    const json = $exportNode(node, $export);
    const nodes = $nodesIn(node);
    if (nodes.every((one) => plain.has(one.getType())) && isFlat(json))
      rows.set(key, { nodes, json: copy(json) });
    return json;
  };
  const root = editorState.read(() => $export($getRoot()), { editor });
  known.set(editor, rows);
  return { root } as SerializedEditorState;
}

/** From now on `onChange` gets the document this way. */
export function exportQuickly(editor: LexicalEditor): () => void {
  quickExports.set(editor, (state) => exportDocument(editor, state));
  return () => {
    quickExports.delete(editor);
    known.delete(editor);
  };
}
