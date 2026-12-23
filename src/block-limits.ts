import { $isCodeNode, CodeNode } from '@lexical/code';
import { $isListNode, ListNode, type ListType } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import {
  $isHeadingNode,
  HeadingNode,
  type HeadingTagType,
  QuoteNode,
} from '@lexical/rich-text';
import { $isTableRowNode, TableNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isRootNode,
  defineExtension,
  type Klass,
  type LexicalEditor,
  type LexicalNode,
  type ParagraphNode,
} from 'lexical';
import { FeedbackNode, RubyNode } from './annotation-nodes.tsx';
import {
  type BlockId,
  isBlockAllowed,
  setAllowedBlocks,
} from './block-access.ts';
import { blockSpecs } from './block-registry.ts';
import { CalloutNode } from './callout-node.ts';
import { CodeGroupNode } from './code-group-node.ts';
import { definedSpecs } from './defined-specs.ts';
import { EmbedNode } from './embed-node.tsx';
import { EquationNode } from './equation-node.tsx';
import { FileNode } from './file-node.tsx';
import { ImageNode } from './image-node.tsx';
import { PullQuoteNode } from './pull-quote-node.ts';
import { SplitBlockNode } from './split-block.ts';
import { VideoNode } from './video-node.tsx';

const limited: Klass<LexicalNode>[] = [
  HeadingNode,
  QuoteNode,
  PullQuoteNode,
  CodeGroupNode,
  CodeNode,
  CalloutNode,
  ListNode,
  TableNode,
  HorizontalRuleNode,
  ImageNode,
  VideoNode,
  FileNode,
  SplitBlockNode,
  EmbedNode,
  EquationNode,
  FeedbackNode,
  RubyNode,
];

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

function $blockId(node: LexicalNode): string {
  if (node instanceof FeedbackNode)
    return node.exportJSON().feedback.kind === 'poll' ? 'poll' : 'review';
  return (
    idsByType[node.getType()] ??
    blockSpecs.find((spec) => spec.matches(node))?.id ??
    'paragraph'
  );
}

/**
 * `setEditorState` runs every transform on the whole document. That is a saved
 * document being opened or an undo, never something a person just added. The
 * number is Lexical's own marker for it.
 */
const fullReconcile = 2;

/** The block was in the document before this edit, for example a saved one. */
function $isKept(editor: LexicalEditor, node: LexicalNode, id: string) {
  if (editor._dirtyType === fullReconcile) return true;
  return editor.getEditorState().read(() => {
    const before = $getNodeByKey(node.getKey());
    return before !== null && $blockId(before) === id;
  });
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
function $asParagraphs(editor: LexicalEditor, node: LexicalNode) {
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
    if ($isTableRowNode(child)) result.push(...$rowAsParagraph(editor, child));
    else if (isBlock(child))
      result.push(
        ...(isBlockAllowed(editor, $blockId(child))
          ? [child]
          : $asParagraphs(editor, child))
      );
    else result.push(...$asParagraphs(editor, child));
  }
  return result;
}

/** Keep the cells of a row on one line. */
function $rowAsParagraph(editor: LexicalEditor, row: LexicalNode) {
  const cells = $asParagraphs(editor, row).filter(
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

/** Prefer a smaller heading, then a larger one. */
function nearestHeading(editor: LexicalEditor, tag: HeadingTagType) {
  const level = Number(tag[1]);
  const levels = [1, 2, 3, 4, 5, 6]
    .filter((candidate) => isBlockAllowed(editor, 'h' + candidate))
    .sort(
      (a, b) =>
        Number(a < level) - Number(b < level) ||
        Math.abs(a - level) - Math.abs(b - level)
    );
  return levels.length > 0 ? (`h${levels[0]}` as HeadingTagType) : null;
}

const listTypes: readonly ListType[] = ['bullet', 'number', 'check'];

/** Keep a heading or a list when the host allows another kind of it. */
function $switchKind(editor: LexicalEditor, node: LexicalNode): boolean {
  if ($isHeadingNode(node)) {
    const tag = nearestHeading(editor, node.getTag());
    if (tag) node.setTag(tag);
    return tag !== null;
  }
  if ($isListNode(node)) {
    const type = listTypes.find((id) => isBlockAllowed(editor, id));
    if (type) node.setListType(type);
    return type !== undefined;
  }
  return false;
}

function $replaceWithText(editor: LexicalEditor, node: LexicalNode) {
  const parent = node.getParent();
  if (node.isInline()) {
    node.replace($createTextNode(node.getTextContent()));
    return;
  }
  const selection = $getSelection();
  const caretInside =
    $isRangeSelection(selection) &&
    [selection.anchor, selection.focus].some(
      (point) =>
        point.type === 'element' &&
        (point.getNode().is(node) || node.isParentOf(point.getNode()))
    );
  const blocks = $asParagraphs(editor, node);
  const isOnlyBlock = $isRootNode(parent) && parent.getChildrenSize() === 1;
  if (blocks.length === 0 && (isOnlyBlock || caretInside))
    blocks.push($createParagraphNode());
  for (const block of blocks) node.insertBefore(block, false);
  node.remove();
  const last = blocks.at(-1);
  if (caretInside && $isElementNode(last)) last.selectEnd();
}

/**
 * Turns blocks the host did not allow into text as they are created, whether by
 * typing, pasting, dropping or a command. Blocks that were already in the
 * document stay, so narrowing the list never rewrites saved content. It
 * registers first, so later extensions can ask which blocks are allowed.
 */
export const blockLimitsExtension = defineExtension({
  name: '@heroui-editor/block-limits',
  config: { blocks: undefined as readonly BlockId[] | undefined },
  register: (editor, { blocks }) => {
    setAllowedBlocks(editor, blocks);
    if (!blocks) return () => undefined;
    return mergeRegister(
      ...limited
        .filter((klass) => editor.hasNodes([klass]))
        .map((klass) =>
          editor.registerNodeTransform(klass, (node) => {
            const id = $blockId(node);
            if (isBlockAllowed(editor, id) || $isKept(editor, node, id)) return;
            if (!$switchKind(editor, node)) $replaceWithText(editor, node);
          })
        )
    );
  },
});
