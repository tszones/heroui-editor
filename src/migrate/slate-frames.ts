import {
  callout,
  columns,
  frameKind,
  isBody,
  isColumn,
  isTitle,
  section,
} from './frames.ts';
import { isInline } from './inline.ts';
import { paragraph, text } from './nodes.ts';
import { slateText } from './slate-inline.ts';
import {
  isInlineNode,
  isSlateText,
  type SlateElement,
  type SlateNode,
  setting,
  slateKind,
  slateSettings,
} from './slate-nodes.ts';
import type { JsonNode, MigrationContext } from './types.ts';

const hasBlocks = (node: SlateElement): boolean =>
  node.children.some(
    (child) =>
      !isSlateText(child) && (slateKind(child) !== 'custom' || hasBlocks(child))
  );
export const isEmptySlate = (node: SlateElement) =>
  slateText(node).trim() === '' && !hasBlocks(node);

/** What `convertEmbed` made of a node, if it made something. */
export function convertedSlate(
  node: SlateElement,
  { options }: MigrationContext
): JsonNode[] | undefined {
  const value = slateSettings(node);
  const own = options.convertEmbed?.(
    String(node.type),
    isEmptySlate(node) ? value : { ...value, children: node.children }
  );
  if (!own) return undefined;
  const nodes =
    typeof own === 'string' ? text(own) : ([own].flat() as JsonNode[]);
  return nodes.every(isInline) ? [paragraph(nodes)] : nodes;
}

const isElement = (node: SlateNode): node is SlateElement => !isSlateText(node);
const indentOf = (node: SlateNode) =>
  isElement(node) ? Number(setting(node, 'indent')) || 0 : 0;

/** The toggle of Plate is one line. What it hides follows, further in. */
export const isToggle = (node: SlateElement) =>
  /^toggle$/i.test(String(node.type)) && node.children.every(isInlineNode);

/** The nodes that a toggle hides, moved back to where the toggle starts. */
export function hiddenNodes(
  nodes: readonly SlateNode[],
  index: number
): SlateNode[] {
  const start = indentOf(nodes[index]) + 1;
  const rest = nodes.slice(index + 1);
  const end = rest.findIndex((node) => indentOf(node) < start);
  return rest
    .slice(0, end < 0 ? rest.length : end)
    .map((node) => ({ ...node, indent: indentOf(node) - start }) as SlateNode);
}

type Read = (
  nodes: readonly SlateNode[],
  at: string,
  first?: number
) => JsonNode[];

/** Callouts, columns and collapsible sections, by the names projects use. */
export function readSlateFrame(
  node: SlateElement,
  at: string,
  context: MigrationContext,
  read: Read
): JsonNode[] | undefined {
  const type = String(node.type);
  const kind = frameKind(type);
  const { children } = node;
  const settings = slateSettings(node, ['align', 'textAlign']);
  if (!kind || isEmptySlate(node)) return undefined;
  if (kind === 'callout')
    return [callout(type, settings, read(children, at), at, context)];
  // Empty text sits between the blocks of some older documents.
  const inside = children.flatMap((child, index) =>
    isElement(child) ? [{ child, index }] : []
  );
  const place = (index: number) => `${at}.children[${index}]`;
  if (kind === 'columns') {
    if (!inside.every(({ child }) => isColumn(String(child.type))))
      return undefined;
    const lanes = inside.map(({ child, index }) => ({
      settings: slateSettings(child),
      blocks: read(child.children, place(index)),
    }));
    return columns(type, settings, lanes, at, context);
  }
  const [first, ...rest] = inside;
  if (!first || !isTitle(String(first.child.type))) return undefined;
  const title = read(first.child.children, place(first.index));
  const body = rest.flatMap(({ child, index }) =>
    isBody(String(child.type))
      ? read(child.children, place(index))
      : read([child], at, index)
  );
  return [section(type, settings, title, body, at, context)];
}
