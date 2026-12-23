import { paragraph } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';

const isNumbered = (block: JsonNode | undefined) =>
  block?.type === 'list' && block.listType === 'number';

/** Blank lines at the ends, and more than one in a row, are only spacing. */
export function tidy(
  blocks: readonly JsonNode[],
  /** Inside a cell, where a line at the end means something. */
  isInner = false
): JsonNode[] {
  const isEmpty = (block: JsonNode | undefined) =>
    block?.type === 'paragraph' && !block.children?.length;
  const isRule = (block: JsonNode | undefined) =>
    block?.type === 'horizontalrule';
  const out: JsonNode[] = [];
  for (const block of blocks) {
    const last = out.at(-1);
    const isSpare =
      isEmpty(block) &&
      (!last || isEmpty(last) || isRule(last) || last.type === 'table');
    if (isSpare || (isRule(block) && (!last || isRule(last)))) continue;
    if (isRule(block) && isEmpty(last)) out.pop();
    // The editor joins numbered lists that touch, and counts on.
    if (isNumbered(block) && isNumbered(last)) out.push(paragraph([]));
    out.push(block);
  }
  while (isEmpty(out.at(-1)) || (!isInner && isRule(out.at(-1)))) out.pop();
  return out;
}
