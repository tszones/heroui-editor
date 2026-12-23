import { CodeNode } from '@lexical/code';
import { ListNode } from '@lexical/list';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { QuoteNode } from '@lexical/rich-text';
import {
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
} from '@lexical/table';
import {
  $getEditor,
  type DOMConversionMap,
  type DOMConversionOutput,
  type Klass,
  type LexicalNode,
} from 'lexical';
import { generated } from './block-style-html.ts';
import { $styledBlockOf } from './block-style-node.ts';
import { readOptions } from './block-style-options.ts';
import { $writeBlockLook, type BlockLook } from './block-style-state.ts';
import { CalloutNode } from './callout-node.ts';
import { CodeGroupNode } from './code-group-node.ts';
import { EmbedNode } from './embed-node.tsx';
import { $adoptPlainCaption } from './image-caption.ts';
import { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { withNumbering } from './list-numbering-html.ts';
import { SplitBlockNode } from './split-block.ts';
import { $setFocusCell } from './table-focus.ts';

function readLook(element: HTMLElement): BlockLook | null {
  const { blockStyle, blockOptions, blockCaption } = element.dataset;
  if (!blockStyle && !blockOptions && !blockCaption) return null;
  return {
    style: blockStyle ?? '',
    options: readOptions(blockOptions ?? null),
    caption: blockCaption ?? '',
  };
}

const sources: readonly [string, ...Klass<LexicalNode>[]][] = [
  ['pre', CodeNode],
  ['table', TableNode],
  ['blockquote', QuoteNode],
  ['ul', ListNode],
  ['ol', ListNode],
  ['hr', HorizontalRuleNode],
  ['div', CodeGroupNode],
  ['aside', CalloutNode],
  ['details', SplitBlockNode],
  ['img', ImageNode],
  ['figure', EmbedNode, ImageNode],
];

function $applyLook(output: DOMConversionOutput | null, look: BlockLook) {
  const node = output?.node;
  if (!node || Array.isArray(node)) return output;
  if ($styledBlockOf(node)) $writeBlockLook(node, look);
  if ($isImageNode(node)) $adoptPlainCaption(node);
  return output;
}

function lookConversions(): DOMConversionMap {
  return Object.fromEntries(
    sources.map(([tag, ...klasses]) => [
      tag,
      (element: HTMLElement) => {
        const look = readLook(element);
        // The host may leave a block out or bring its own class for it.
        // Numbered lists come here even without a style, for their numbers.
        if (!look && tag !== 'ol') return null;
        const nodes = $getEditor()._nodes;
        const plain = klasses
          .map((klass) => nodes.get(klass.getType())?.klass)
          .map((own) => own?.importDOM?.()?.[tag]?.(element))
          .find(Boolean);
        const base =
          plain && tag === 'ol' ? withNumbering(element, plain) : plain;
        if (!look || !base) return base ?? null;
        return {
          priority: 4 as const,
          conversion: (target: HTMLElement) =>
            $applyLook(base.conversion(target), look),
        };
      },
    ])
  );
}

/** A column the writer singled out, and a cell that heads its row and column. */
const markedCell = (element: HTMLElement) => {
  const isFocus = element.hasAttribute('data-focus-column');
  const header = Object.values(TableCellHeaderStates).find(
    (state) => String(state) === element.dataset.cellHeader
  );
  if (!isFocus && !header) return null;
  const base = TableCellNode.importDOM?.()?.[element.localName]?.(element);
  if (!base) return null;
  return {
    priority: 4 as const,
    conversion: (target: HTMLElement) => {
      const output = base.conversion(target);
      if (output?.node instanceof TableCellNode) {
        if (isFocus) $setFocusCell(output.node, true);
        if (header) output.node.setHeaderStyles(header);
      }
      return output;
    },
  };
};

const lookSources = lookConversions();

/**
 * The export puts a captioned block in a figure. Lexical would wrap a divider,
 * image or link in there in a paragraph, so the figure stands for the block.
 */
const captionedFigure = (element: HTMLElement) => {
  const inner = element.querySelector<HTMLElement>(
    ':scope > :is(hr, img, figure)[data-block-caption]'
  );
  const base = inner && lookSources[inner.localName]?.(inner);
  if (!base) return lookSources.figure?.(element) ?? null;
  return {
    priority: 4 as const,
    conversion: () => {
      const output = base.conversion(inner);
      return output && { ...output, after: () => [] };
    },
  };
};

const skipGenerated = (element: HTMLElement) =>
  element.hasAttribute(generated)
    ? {
        priority: 4 as const,
        conversion: () => ({ node: null, after: () => [] }),
      }
    : null;

/** Reads styles back from HTML and skips the text the export added. */
export const blockLookConversions: DOMConversionMap = {
  ...lookSources,
  figure: captionedFigure,
  figcaption: skipGenerated,
  caption: skipGenerated,
  tfoot: skipGenerated,
  td: markedCell,
  th: markedCell,
};
