/** A saved node as plain data, for the passes that resolve review marks. */
export interface JsonNode {
  type?: string;
  version?: unknown;
  children?: JsonNode[];
  /** Content beside the children, such as the caption of an image. */
  $slots?: Record<string, JsonNode>;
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
  change?: string;
  text?: string;
  mode?: unknown;
  detail?: unknown;
  style?: unknown;
  /** Fields that extensions keep on a node. */
  $?: unknown;
}

/** True when `test` holds for the node or for anything inside it. */
export function someNode(
  node: JsonNode,
  test: (node: JsonNode) => boolean | undefined
): boolean {
  if (test(node)) return true;
  const inside = (child: JsonNode) => someNode(child, test);
  return (
    (node.children ?? []).some(inside) ||
    Object.values(node.$slots ?? {}).some(inside)
  );
}

/** The same node with `change` applied to the children of every slot. */
export function mapSlots(
  node: JsonNode,
  change: (children: JsonNode[] | undefined) => JsonNode[]
): JsonNode {
  if (!node.$slots) return node;
  const slots = Object.entries(node.$slots).map(([name, slot]) => [
    name,
    { ...slot, children: change(slot.children) },
  ]);
  return { ...node, $slots: Object.fromEntries(slots) };
}
