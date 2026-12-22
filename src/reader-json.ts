import type { SerializedEditorState } from 'lexical';
import {
  type PendingExportMode,
  projectRootChildren,
} from './export-projection.ts';

/** One saved node. Fields come from storage, so read them with a type check. */
export interface ReaderNode {
  type: string;
  children?: ReaderNode[];
  [field: string]: unknown;
}

export interface ReaderDocument {
  /** Set when the document stores a direction on its root. */
  direction?: 'ltr' | 'rtl';
  nodes: ReaderNode[];
}

/** What the reader accepts: editor state, its JSON string, or nothing yet. */
export type ReaderInput = SerializedEditorState | string | null | undefined;

const maxDepth = 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Text of a subtree without recursion, for branches nested past the limit. */
function flatText(children: unknown[]): string {
  const stack: unknown[] = [...children].reverse();
  let text = '';
  while (stack.length) {
    const node = stack.pop();
    if (!isRecord(node)) continue;
    if (typeof node.text === 'string') text += node.text;
    if (Array.isArray(node.children))
      for (let i = node.children.length - 1; i >= 0; i--)
        stack.push(node.children[i]);
  }
  return text;
}

function readNodes(children: unknown[], depth: number): ReaderNode[] {
  const nodes: ReaderNode[] = [];
  for (const child of children) {
    if (!isRecord(child) || typeof child.type !== 'string') continue;
    const node: ReaderNode = {
      ...child,
      type: child.type,
      children: undefined,
    };
    if (Array.isArray(child.children)) {
      node.children =
        depth < maxDepth
          ? readNodes(child.children, depth + 1)
          : [{ type: 'text', text: flatText(child.children) }];
    } else delete node.children;
    nodes.push(node);
  }
  return nodes;
}

/** Comments and suggestions are review data. Skip the copy when there are none. */
function project(root: ReaderNode, mode: PendingExportMode): ReaderNode[] {
  const resolved = projectRootChildren(root, mode);
  return resolved ? readNodes(resolved, 0) : (root.children ?? []);
}

/** Never throws. Anything that is not a document reads as an empty one. */
export function readReaderDocument(
  input: unknown,
  pending: PendingExportMode = 'final'
): ReaderDocument {
  let value = input;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return { nodes: [] };
    }
  }
  const root = isRecord(value) ? value.root : undefined;
  if (!isRecord(root) || !Array.isArray(root.children)) return { nodes: [] };
  const children = readNodes(root.children, 0);
  const { direction } = root;
  return {
    nodes: project({ type: 'root', children }, pending),
    ...(direction === 'ltr' || direction === 'rtl' ? { direction } : {}),
  };
}

export const stringOf = (value: unknown): string =>
  typeof value === 'string' ? value : '';

/** Blocks that cannot sit inside `<p>`: the parser would move them out. */
const blockTypes = new Set([
  'paragraph',
  'heading',
  'quote',
  'pull-quote',
  'list',
  'listitem',
  'code',
  'code-group',
  'callout',
  'table',
  'tablerow',
  'tablecell',
  'horizontalrule',
  'image',
  'media-embed',
  'feedback',
  'split',
  'split-lane',
]);

export const isBlockNode = (node: ReaderNode): boolean =>
  blockTypes.has(node.type) ||
  (node.type === 'equation' && node.inline !== true);
