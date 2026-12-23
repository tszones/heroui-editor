import { $createParagraphNode, type ParagraphNode } from 'lexical';
import type { SplitLaneNode } from './split-block.ts';

/**
 * A column holds blocks. Beside a picture the caret is in the column itself, so
 * text typed there gets a paragraph, or it would be missing from exports.
 */
export function $keepLines(lane: SplitLaneNode): void {
  if (lane.isEmpty()) {
    lane.append($createParagraphNode());
    return;
  }
  let line: ParagraphNode | null = null;
  for (const child of lane.getChildren()) {
    if (!child.isInline()) {
      line = null;
      continue;
    }
    if (!line) {
      line = $createParagraphNode();
      child.insertBefore(line, false);
    }
    line.append(child);
  }
}
