import type { SerializedEditorState } from 'lexical';
import { type JsonNode, mapSlots, someNode } from './export-json.ts';
import { coalesceListChildren } from './list-coalesce.ts';
import { normalizeUrl } from './url-policy.ts';

export type PendingExportMode = 'final' | 'baseline';

interface JsonRoot {
  root: JsonNode;
}

const projectedTypes = new Set([
  'heroui-comment-mark',
  'heroui-suggestion-mark',
  'heroui-suggestion-block',
]);

const isUnsafeLink = (node: JsonNode) =>
  node.type === 'link' &&
  typeof node.url === 'string' &&
  normalizeUrl(node.url) !== node.url;

function sanitizeLinkNode(node: JsonNode): JsonNode | JsonNode[] {
  if (node.type === 'link' && typeof node.url === 'string') {
    const url = normalizeUrl(node.url);
    if (!url) return sanitizeLinkChildren(node.children);
    return {
      ...node,
      url,
      children: sanitizeLinkChildren(node.children),
    };
  }
  const safe = mapSlots(node, sanitizeLinkChildren);
  if (!Array.isArray(node.children)) return safe;
  return { ...safe, children: sanitizeLinkChildren(node.children) };
}

function sanitizeLinkChildren(children: JsonNode[] | undefined): JsonNode[] {
  const out: JsonNode[] = [];
  for (const child of children ?? []) {
    const next = sanitizeLinkNode(child);
    if (Array.isArray(next)) out.push(...next);
    else out.push(next);
  }
  return out;
}

const isProjected = (node: JsonNode) =>
  node.type !== undefined && projectedTypes.has(node.type);

function blockTypeOf(value: unknown) {
  switch (value) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'quote':
    case 'bullet':
    case 'number':
    case 'check':
      return value;
  }
  return 'paragraph';
}

function paragraphNode(children: JsonNode[]): JsonNode {
  return {
    children,
    direction: null,
    format: '',
    indent: 0,
    textFormat: 0,
    textStyle: '',
    type: 'paragraph',
    version: 1,
  };
}

function listBlock(type: string, children: JsonNode[]): JsonNode {
  return {
    children: [
      {
        checked: false,
        children,
        direction: null,
        format: '',
        indent: 0,
        type: 'listitem',
        value: 1,
        version: 1,
      },
    ],
    direction: null,
    format: '',
    indent: 0,
    listType: type,
    start: 1,
    tag: type === 'number' ? 'ol' : 'ul',
    type: 'list',
    version: 1,
  };
}

function materializeBlock(node: JsonNode, children: JsonNode[]): JsonNode {
  const type = blockTypeOf(node.blockType);
  const paragraph = paragraphNode(children);
  if (type === 'paragraph') return paragraph;
  if (type[0] === 'h') return { ...paragraph, type: 'heading', tag: type };
  if (type === 'quote') return { ...paragraph, type };
  return listBlock(type, children);
}

function projectChildren(
  children: JsonNode[] | undefined,
  mode: PendingExportMode
): JsonNode[] {
  return (children ?? []).flatMap((child) => projectNode(child, mode));
}

function hasBlockDelete(children: JsonNode[] | undefined): boolean {
  return (children ?? []).some((child) => {
    if (
      child.type === 'heroui-suggestion-mark' &&
      child.scope === 'block' &&
      child.role === 'delete'
    )
      return true;
    return hasBlockDelete(child.children);
  });
}

function projectNode(node: JsonNode, mode: PendingExportMode): JsonNode[] {
  if (node.type === 'heroui-comment-mark')
    return projectChildren(node.children, mode);
  if (node.type === 'heroui-suggestion-mark') {
    const keep =
      mode === 'final' ? node.role === 'insert' : node.role === 'delete';
    return keep ? projectChildren(node.children, mode) : [];
  }
  if (node.type === 'heroui-suggestion-block') {
    if (mode !== 'final') return [];
    return [materializeBlock(node, projectChildren(node.children, mode))];
  }
  const resolved = mapSlots(node, (inside) => projectChildren(inside, mode));
  if (!Array.isArray(node.children)) return [resolved];
  const children = projectChildren(node.children, mode);
  if (
    mode === 'final' &&
    children.length === 0 &&
    hasBlockDelete(node.children)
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
  const unsafeLinks = someNode(root, isUnsafeLink);
  if (!someNode(root, isProjected) && !unsafeLinks) return null;
  const copy: JsonNode = JSON.parse(JSON.stringify(root));
  const children = projectChildren(copy.children, mode);
  return unsafeLinks ? sanitizeLinkChildren(children) : children;
}

export function projectJson(
  state: SerializedEditorState,
  mode: PendingExportMode,
  coalesceLists: boolean
): { json: SerializedEditorState; changed: boolean } {
  const value: JsonRoot = state;
  const resolved = projectRootChildren(value.root, mode);
  if (!resolved) return { json: state, changed: false };
  const children = coalesceLists ? coalesceListChildren(resolved) : resolved;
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

/** Builds a serialized state with pending markers projected for export. */
export function projectExportJson(
  state: SerializedEditorState,
  mode: PendingExportMode
): { json: SerializedEditorState; changed: boolean } {
  return projectJson(state, mode, false);
}
