import type { SerializedEditorState } from 'lexical';
import { type JsonNode, mapSlots, someNode } from './export-json.ts';
import { normalizeUrl } from './url-policy.ts';

export type PendingExportMode = 'final' | 'baseline';

interface JsonRoot {
  root: JsonNode;
}

/** A comment, a suggestion or a link that a reader must not follow. */
const mustChange = ({ type, url }: JsonNode) =>
  type?.startsWith('heroui-') ||
  (type === 'link' && typeof url === 'string' && normalizeUrl(url) !== url);

function sanitizeLinkChildren(children: JsonNode[] | undefined): JsonNode[] {
  return (children ?? []).flatMap((node) => {
    const inside = sanitizeLinkChildren(node.children);
    if (node.type === 'link' && typeof node.url === 'string') {
      const url = normalizeUrl(node.url);
      return url ? { ...node, url, children: inside } : inside;
    }
    const safe = mapSlots(node, sanitizeLinkChildren);
    return node.children ? { ...safe, children: inside } : safe;
  });
}

/** An entry that only holds a nested list. It has no number of its own. */
const isHolder = (item: JsonNode) => item.children?.[0]?.type === 'list';

/** What every block saves beside its own fields. */
const plain = { direction: null, format: '', indent: 0, version: 1 };

function listBlock(
  listType: string,
  children: JsonNode[],
  checked: boolean
): JsonNode {
  const item = { ...plain, type: 'listitem', value: 1, checked, children };
  const tag = listType === 'number' ? 'ol' : 'ul';
  return { ...plain, type: 'list', listType, start: 1, tag, children: [item] };
}

function materializeBlock(
  node: JsonNode,
  children: JsonNode[],
  before?: JsonNode
): JsonNode {
  const type = typeof node.blockType === 'string' ? node.blockType : '';
  const paragraph: JsonNode = {
    ...plain,
    type: 'paragraph',
    textFormat: 0,
    textStyle: '',
    children,
  };
  if (/^h[1-4]$/.test(type))
    return { ...paragraph, type: 'heading', tag: type };
  if (type === 'quote') return { ...paragraph, type };
  if (!/^(bullet|number|check)$/.test(type)) return paragraph;
  // New words for an entry that is done do not undo it.
  const old = before?.children?.findLast((item) => !isHolder(item));
  const isDone = node.change === 'replace' && old?.checked === true;
  return listBlock(type, children, isDone);
}

function projectChildren(
  children: JsonNode[] | undefined,
  mode: PendingExportMode
): JsonNode[] {
  return join(
    (children ?? []).flatMap((child, index, all) =>
      projectNode(child, mode, all[index - 1])
    )
  );
}

/** The same for neighbors that can be one text or one list. */
function kindOf(node?: JsonNode) {
  if (node?.type === 'list') return node.listType;
  return (
    node?.type === 'text' &&
    node.mode === 'normal' &&
    !node.$ &&
    typeof node.text === 'string' &&
    // Stored fields can be anything, also what cannot be made into a string.
    JSON.stringify([node.format, node.style, node.detail])
  );
}

function merge(first: JsonNode, second: JsonNode): JsonNode {
  if (first.type === 'text')
    return { ...first, text: `${first.text}${second.text}` };
  let value = typeof first.start === 'number' ? first.start : 1;
  const items = [first, second].flatMap(({ children }) => children ?? []);
  return {
    ...first,
    children: items.map((item) => ({
      ...item,
      value: isHolder(item) ? value : value++,
    })),
  };
}

/**
 * What a mark had cut in pieces is one text or one list again, as in the
 * editor. Lists in pieces would each start their own numbers.
 */
function join(nodes: JsonNode[]): JsonNode[] {
  const joined: JsonNode[] = [];
  for (const node of nodes) {
    const last = joined.at(-1);
    const kind = kindOf(node);
    if (last && kind && kind === kindOf(last))
      joined.splice(-1, 1, merge(last, node));
    else joined.push(node);
  }
  return joined;
}

const isBlockDelete = (node: JsonNode) =>
  node.type === 'heroui-suggestion-mark' &&
  node.scope === 'block' &&
  node.role === 'delete';

function projectNode(
  node: JsonNode,
  mode: PendingExportMode,
  before?: JsonNode
): JsonNode[] {
  const { type, role } = node;
  const isSuggestion = type === 'heroui-suggestion-mark';
  if (isSuggestion && role !== (mode === 'final' ? 'insert' : 'delete'))
    return [];
  if (isSuggestion || type === 'heroui-comment-mark')
    return projectChildren(node.children, mode);
  if (type === 'heroui-suggestion-block') {
    if (mode !== 'final') return [];
    const words = projectChildren(node.children, mode);
    return [materializeBlock(node, words, before)];
  }
  const resolved = mapSlots(node, (inside) => projectChildren(inside, mode));
  if (!node.children) return [resolved];
  const children = projectChildren(node.children, mode);
  const isEmptied = node.children.length > 0 && children.length === 0;
  if (
    isEmptied &&
    (type === 'link' ||
      type === 'autolink' ||
      (mode === 'final' && someNode(node, isBlockDelete)))
  )
    return [];
  return [{ ...resolved, children }];
}

/**
 * The root's children with suggestions, comments and unsafe links resolved,
 * or null when there is nothing to resolve. `root` itself is left alone.
 */
export function projectRootChildren(
  root: JsonNode,
  mode: PendingExportMode
): JsonNode[] | null {
  if (!someNode(root, mustChange)) return null;
  return sanitizeLinkChildren(projectChildren(root.children, mode));
}

/** Builds a serialized state with pending markers projected for export. */
export function projectExportJson(
  state: SerializedEditorState,
  mode: PendingExportMode
): { json: SerializedEditorState; changed: boolean } {
  const value: JsonRoot = state;
  const children = projectRootChildren(value.root, mode);
  if (!children) return { json: state, changed: false };
  const projected = JSON.stringify({
    ...value,
    root: {
      ...value.root,
      children,
    },
  });
  return {
    json: JSON.parse(projected) as SerializedEditorState,
    changed: true,
  };
}
