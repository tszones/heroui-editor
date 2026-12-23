import { type LinkTarget, link } from './media.ts';
import type { JsonNode, MigrationContext } from './types.ts';

/** Converted nodes, with the link of the old text around them. */
export interface Piece {
  nodes: JsonNode[];
  link?: LinkTarget;
  at: string;
}

/** A stretch of text, or a block that cannot stay inside a line. */
export type Run = { inline: JsonNode[] } | { block: JsonNode };

const inlineTypes = new Set(['text', 'tab', 'linebreak', 'link']);

export const isInline = (node: JsonNode) =>
  inlineTypes.has(node.type) || node.inline === true;

/** Joins neighbors with the same link and splits the line at every block. */
export function readRuns(pieces: Piece[], context: MigrationContext): Run[] {
  const runs: Run[] = [];
  let run: JsonNode[] | null = null;
  let open: Piece | null = null;
  const push = (nodes: JsonNode[]) => {
    if (!nodes.length) return;
    if (!run) {
      run = [];
      runs.push({ inline: run });
    }
    run.push(...nodes);
  };
  const closeLink = () => {
    if (open?.link) push(link(open.link, open.nodes, open.at, context));
    open = null;
  };
  for (const piece of pieces) {
    const block = piece.nodes.find((node) => !isInline(node));
    const target = block ? undefined : piece.link;
    if (block && piece.link)
      context.report.add(
        'media-layout removed',
        { link: piece.link.url },
        piece.at
      );
    if (open && target && open.link?.url === target.url) {
      open.nodes.push(...piece.nodes);
      continue;
    }
    closeLink();
    if (target) open = { ...piece, nodes: [...piece.nodes] };
    else if (!block) push(piece.nodes);
    else
      for (const node of piece.nodes) {
        runs.push({ block: node });
        run = null;
      }
  }
  closeLink();
  return runs;
}
