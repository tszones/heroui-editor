import type { LexicalEditor, SerializedEditorState } from 'lexical';
import { normalizeUrl } from './link-url.ts';

export type PendingExportMode = 'final' | 'baseline';

interface JsonNode {
  type?: string;
  version?: unknown;
  children?: JsonNode[];
  direction?: unknown;
  format?: unknown;
  indent?: unknown;
  textFormat?: unknown;
  textStyle?: unknown;
  checked?: unknown;
  listType?: unknown;
  start?: unknown;
  value?: unknown;
  tag?: string;
  scope?: string;
  role?: string;
  blockType?: string;
  url?: string;
}

interface JsonRoot {
  root: JsonNode;
}

const projectedTypes = new Set([
  'heroui-comment-mark',
  'heroui-suggestion-mark',
  'heroui-suggestion-block',
]);

function needsLinkSanitize(node: JsonNode): boolean {
  if (
    node.type === 'link' &&
    typeof node.url === 'string' &&
    normalizeUrl(node.url) !== node.url
  )
    return true;
  return Array.isArray(node.children) && node.children.some(needsLinkSanitize);
}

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
  if (!Array.isArray(node.children)) return node;
  return { ...node, children: sanitizeLinkChildren(node.children) };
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

function containsProjectedNode(node: JsonNode): boolean {
  if (node.type && projectedTypes.has(node.type)) return true;
  return (
    Array.isArray(node.children) && node.children.some(containsProjectedNode)
  );
}

function blockTypeOf(value: unknown) {
  switch (value) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'quote':
    case 'bullet':
    case 'number':
    case 'check':
      return value;
    default:
      return 'paragraph';
  }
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
  if (type === 'paragraph') return paragraphNode(children);
  if (type === 'h1' || type === 'h2' || type === 'h3')
    return { ...paragraphNode(children), type: 'heading', tag: type };
  if (type === 'quote') return { ...paragraphNode(children), type: 'quote' };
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
  if (!Array.isArray(node.children)) return [node];
  const children = projectChildren(node.children, mode);
  if (
    mode === 'final' &&
    children.length === 0 &&
    hasBlockDelete(node.children)
  )
    return [];
  return [{ ...node, children }];
}

/** Builds a serialized state with pending markers projected for export. */
export function projectExportJson(
  state: SerializedEditorState,
  mode: PendingExportMode
): { json: SerializedEditorState; changed: boolean } {
  const source: JsonRoot = state;
  const projectedNodes = containsProjectedNode(source.root);
  const unsafeLinks = needsLinkSanitize(source.root);
  if (!projectedNodes && !unsafeLinks) return { json: state, changed: false };
  const value = JSON.parse(JSON.stringify(state)) as JsonRoot;
  let children = projectChildren(value.root.children, mode);
  if (unsafeLinks) children = sanitizeLinkChildren(children);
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

/** A throwaway EditorState from the same editor keeps the host's node registry. */
export function projectedInlineState(
  editor: LexicalEditor,
  mode: PendingExportMode
) {
  const { json, changed } = projectExportJson(
    editor.getEditorState().toJSON(),
    mode
  );
  return changed ? editor.parseEditorState(JSON.stringify(json)) : null;
}
