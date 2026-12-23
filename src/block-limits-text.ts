import { $isCodeNode } from '@lexical/code';
import { $isTableRowNode } from '@lexical/table';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $isElementNode,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
} from 'lexical';
import { FeedbackNode } from './annotation-nodes.tsx';
import { isBlockAllowed } from './block-access.ts';
import { blockSpecs } from './block-registry.ts';
import { definedSpecs } from './defined-specs.ts';

const idsByType: Record<string, string> = {
  table: 'table',
  horizontalrule: 'divider',
  image: 'image',
  video: 'video',
  attachment: 'file',
  'media-embed': 'embed',
  equation: 'equation',
  ruby: 'ruby',
};

export function $blockId(node: LexicalNode): string {
  if (node instanceof FeedbackNode)
    return node.exportJSON().feedback.kind === 'poll' ? 'poll' : 'review';
  return (
    idsByType[node.getType()] ??
    blockSpecs.find((spec) => spec.matches(node))?.id ??
    'paragraph'
  );
}

function $paragraph(text: string): ParagraphNode {
  const paragraph = $createParagraphNode();
  text.split('\n').forEach((line, index) => {
    if (index > 0) paragraph.append($createLineBreakNode());
    if (line) paragraph.append($createTextNode(line));
  });
  return paragraph;
}

/** The text of a block as paragraphs. Bold, links and the like stay. */
export function $asParagraphs(
  editor: LexicalEditor,
  node: LexicalNode,
  isAllowed = (id: string) => isBlockAllowed(editor, id)
): LexicalNode[] {
  if (!$isElementNode(node) || $isCodeNode(node)) {
    const text = node.getTextContent().trim();
    return text ? [$paragraph(text)] : [];
  }
  // Rows and cells are none: what they hold is looked at one by one.
  const isBlock = (child: LexicalNode) =>
    child.getType() in idsByType ||
    child instanceof FeedbackNode ||
    [...blockSpecs, ...definedSpecs(editor)].some((spec) =>
      spec.matches(child)
    );
  const result: LexicalNode[] = [];
  let line: ParagraphNode | null = null;
  for (const child of node.getChildren()) {
    if (child.isInline()) {
      if (!line) {
        line = $createParagraphNode();
        result.push(line);
      }
      line.append(child);
      continue;
    }
    line = null;
    if ($isTableRowNode(child))
      result.push(...$rowAsParagraph(editor, child, isAllowed));
    else if (isBlock(child))
      result.push(
        ...(isAllowed($blockId(child))
          ? [child]
          : $asParagraphs(editor, child, isAllowed))
      );
    else result.push(...$asParagraphs(editor, child, isAllowed));
  }
  return result;
}

/** Keep the cells of a row on one line. */
function $rowAsParagraph(
  editor: LexicalEditor,
  row: LexicalNode,
  isAllowed: (id: string) => boolean
) {
  const cells = $asParagraphs(editor, row, isAllowed).filter(
    (cell) => cell.getTextContent().trim() !== ''
  );
  if (cells.length === 0) return [];
  const line = $createParagraphNode();
  cells.forEach((cell, index) => {
    if (index > 0) line.append($createTextNode(' | '));
    if ($isElementNode(cell)) line.append(...cell.getChildren());
  });
  return [line];
}
