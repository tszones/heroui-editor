import type { SerializedEditorState } from 'lexical';
import type { EditorExtension } from './define-command.ts';
import {
  type PendingExportMode,
  projectRootChildren,
} from './export-projection.ts';
import { blocksIn } from './extension-list.ts';
import { isTooDeep } from './json-depth.ts';
import { definitionIn, markDefined } from './reader-defined.tsx';

/** One saved node. Fields come from storage, so read them with a type check. */
export interface ReaderNode {
  type: string;
  children?: ReaderNode[];
  /** Content beside the children, such as the caption of an image. */
  $slots?: Record<string, ReaderNode>;
  [field: string]: unknown;
}

export interface ReaderDocument {
  /** Set when the document stores a direction on its root. */
  direction?: 'ltr' | 'rtl';
  /** Settings saved under `$` on the root node. */
  settings?: Record<string, unknown>;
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
    const { children: inside, $slots, ...fields } = child;
    const node: ReaderNode = { ...fields, type: child.type };
    for (const name of Object.keys(fields))
      if (isTooDeep(fields[name])) node[name] = undefined;
    if (Array.isArray(inside))
      node.children =
        depth < maxDepth
          ? readNodes(inside, depth + 1)
          : [{ type: 'text', text: flatText(inside) }];
    if (isRecord($slots) && depth < maxDepth)
      node.$slots = readSlots($slots, depth + 1);
    nodes.push(node);
  }
  return nodes;
}

function readSlots(
  slots: Record<string, unknown>,
  depth: number
): Record<string, ReaderNode> {
  return Object.fromEntries(
    Object.entries(slots).flatMap(([name, slot]) =>
      readNodes([slot], depth).map((node) => [name, node])
    )
  );
}

/** Comments and suggestions are review data. Skip the copy when there are none. */
function project(root: ReaderNode, mode: PendingExportMode): ReaderNode[] {
  const resolved = projectRootChildren(root, mode);
  return resolved ? readNodes(resolved, 0) : (root.children ?? []);
}

/** Never throws. Anything that is not a document reads as an empty one. */
export function readReaderDocument(
  input: unknown,
  pending: PendingExportMode = 'final',
  extensions: readonly EditorExtension[] = []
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
  const settings = isRecord(root.$) ? root.$ : undefined;
  const nodes = project({ type: 'root', children }, pending);
  if (extensions.length) markDefined(nodes, blocksIn(extensions));
  return {
    nodes,
    direction:
      direction === 'ltr' || direction === 'rtl' ? direction : undefined,
    ...(settings ? { settings } : {}),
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
  'video',
  'attachment',
  'feedback',
  'split',
  'split-lane',
]);

export const isBlockNode = (node: ReaderNode): boolean =>
  blockTypes.has(node.type) ||
  definitionIn(node) !== undefined ||
  (node.type === 'equation' && node.inline !== true);
