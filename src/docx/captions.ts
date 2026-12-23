import { paragraph } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';

const wordsOf = (node: JsonNode): string =>
  node.type === 'linebreak'
    ? ' '
    : String(node.text ?? '') + (node.children ?? []).map(wordsOf).join('');

/** An image holds its caption as text, with links and marks. */
function captionImage(image: JsonNode, caption: JsonNode) {
  image.$slots = { caption: paragraph(caption.children ?? []) };
}

/** The title of a table is plain text. */
function captionTable(table: JsonNode, caption: JsonNode) {
  table.$ = {
    ...(table.$ as Record<string, unknown> | undefined),
    caption: wordsOf(caption).trim(),
  };
}

const hasCaption = (node: JsonNode) =>
  Boolean(node.$slots ?? (node.$ as { caption?: string } | undefined)?.caption);

/**
 * Word writes captions as paragraphs of their own: below pictures, above or
 * below tables. They move into the block they belong to.
 */
export function joinCaptions(
  blocks: readonly JsonNode[],
  captions: ReadonlySet<JsonNode>
): JsonNode[] {
  const out: JsonNode[] = [];
  blocks.forEach((block, index) => {
    if (!captions.has(block)) {
      out.push(block);
      return;
    }
    const before = out.at(-1);
    const after = blocks[index + 1];
    if (before?.type === 'image' && !hasCaption(before))
      captionImage(before, block);
    else if (after?.type === 'table' && !hasCaption(after))
      captionTable(after, block);
    else if (before?.type === 'table' && !hasCaption(before))
      captionTable(before, block);
    else if (after?.type === 'image' && !hasCaption(after))
      captionImage(after, block);
    else out.push(block);
  });
  return out;
}
