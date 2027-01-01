import { $isCodeNode } from '@lexical/code';
import { DOMRenderExtension, domOverride } from '@lexical/html';
import { ListNode } from '@lexical/list';
import { QuoteNode } from '@lexical/rich-text';
import { $isTableNode, TableCellNode, TableNode } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import {
  $nodesOfType,
  configExtension,
  defineExtension,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { $renderBlockParts, $slotBetweenParts } from './block-parts-dom.ts';
import { $renderBlockLook, $renderedLook } from './block-style-dom.ts';
import type { BlockStyles } from './block-style-model.ts';
import { dropSlots, isStyledNode } from './block-style-nodes.ts';
import { offerBlockStyles, offeredStyles } from './block-style-registry.ts';
import {
  $renderCodeFold,
  toggleCodeFold,
  unfoldOnScroll,
} from './code-fold.ts';
import {
  $codeParts,
  $isCodeGroupNode,
  CodeGroupNode,
} from './code-group-node.ts';
import {
  codeFrameExtension,
  codeHighlightExtension,
} from './code-highlight.ts';
import { codeLinesFor, renderCodeLayers } from './code-on-demand.ts';
import { $renderCodeTabs, registerCodeTabs } from './code-tabs.ts';
import {
  documentParts,
  readTableFigures,
  tableFigures,
} from './document-parts-store.ts';
import { readWithRules } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';
import { SplitLaneNode } from './split-block.ts';
import { $renderTableCaption } from './table-caption.ts';
import { $isFocusCell } from './table-focus.ts';
import { $renderFrozenColumn } from './table-frozen.ts';
import { $renderTableWidths } from './table-widths-render.ts';

const totalLabels = new WeakMap<LexicalEditor, string>();

const waitingForFigures = new WeakMap<LexicalEditor, () => void>();

function stopWaiting(editor: LexicalEditor) {
  waitingForFigures.get(editor)?.();
  waitingForFigures.delete(editor);
}

function $figures(editor: LexicalEditor, table: TableNode, element: HTMLElement) {
  const marks = offeredStyles(editor).table !== undefined;
  const totals = $renderedLook(editor, table)?.look.options.totals === true;
  const parts = readTableFigures();
  if (parts) {
    parts.$renderTableFigures(editor, table, element, {
      marks,
      totals,
      label: totalLabels.get(editor) ?? 'Total',
    });
    return;
  }
  if ((!marks && !totals) || waitingForFigures.has(editor)) return;
  // Tables, their contents and the root can change during the download.
  // Read the current DOM once on arrival without creating an edit or undo step.
  const draw = () => {
    if (!readTableFigures()) {
      const state = documentParts.read();
      if ('status' in state && state.status === 'failed') tableFigures.warm();
      return;
    }
    stopWaiting(editor);
    if (!editor.getRootElement()) return;
    editor.read('latest', () => {
      for (const node of $nodesOfType(TableNode)) {
        const target = editor.getElementByKey(node.getKey());
        if (target) $figures(editor, node, target);
      }
    });
  };
  waitingForFigures.set(
    editor,
    mergeRegister(documentParts.listen(draw), tableFigures.listen(draw))
  );
  documentParts.warm();
  // The first table may appear after another part failed to load.
  draw();
}

function $renderTable(
  editor: LexicalEditor,
  table: TableNode,
  element: HTMLElement
): void {
  $figures(editor, table, element);
  $renderTableCaption(editor, table, element);
  $renderTableWidths(table, element);
  $renderFrozenColumn(table, element);
}

function $render(
  editor: LexicalEditor,
  node: LexicalNode,
  element: HTMLElement
): void {
  $renderBlockLook(editor, node, element);
  if ($isCodeNode(node)) {
    $renderCodeFold(editor, node.getKey(), element);
    renderCodeLayers(editor, node.getKey(), element);
  }
  if ($isTableNode(node)) $renderTable(editor, node, element);
  else $renderBlockParts(editor, node, element);
  if (!$isCodeGroupNode(node)) return;
  // Parts take their look from the group and are not dirty themselves.
  for (const part of $codeParts(node)) {
    const child = editor.getElementByKey(part.getKey());
    if (child) $render(editor, part, child);
  }
  const style = $renderedLook(editor, node)?.style;
  $renderCodeTabs(
    editor,
    node,
    element,
    style?.block === 'code' && style.group?.tabs === true
  );
}

function registerBlockStyles(editor: LexicalEditor): () => void {
  const codeLines = () => codeLinesFor(editor);
  return mergeRegister(
    () => stopWaiting(editor),
    registerCodeTabs(editor),
    ...dropSlots(editor),
    editor.hasNodes([CodeGroupNode])
      ? editor.registerMutationListener(CodeGroupNode, () =>
          codeLines()?.drawAll()
        )
      : () => {},
    editor.registerRootListener((root) => {
      if (!root) return;
      return unfoldOnScroll(root, (code) => {
        const key = codeLines()?.keyOf(code);
        if (key) toggleCodeFold(editor, key, true);
      });
    })
  );
}

/** Blocks whose own text sits between a header and a footer. */
const hasParts = (node: LexicalNode): node is LexicalNode =>
  node instanceof QuoteNode ||
  node instanceof ListNode ||
  node instanceof SplitLaneNode;

/** Tags the export writes a style on, or adds text of its own with. */
const lookTags =
  'pre table blockquote ul ol hr div aside details img figure figcaption caption tfoot td th'.split(
    ' '
  );

/** Renders, exports and reads back the style and switches of each block. */
export const blockStyleExtension = defineExtension({
  name: '@heroui-editor/block-styles',
  dependencies: [
    codeHighlightExtension,
    codeFrameExtension,
    configExtension(DOMRenderExtension, {
      overrides: [
        domOverride([isStyledNode], {
          $decorateDOM: (node, _prev, element, editor) =>
            $render(editor, node, element),
          $exportDOM: (node, $next, editor) => {
            const { cells, look } = htmlWriters;
            const $write =
              cells && $isTableNode(node) ? () => cells($next()) : $next;
            return look
              ? look(editor, node, $write, totalLabels.get(editor) ?? 'Total')
              : $write();
          },
        }),
        domOverride([hasParts], {
          $getDOMSlot: (_node, _element, $next) => $slotBetweenParts($next()),
        }),
        domOverride([TableCellNode], {
          $exportDOM(node, $next) {
            const output = $next();
            if (!(output.element instanceof HTMLElement)) return output;
            if ($isFocusCell(node))
              output.element.setAttribute('data-focus-column', '');
            if (node.hasHeader())
              output.element.dataset.cellHeader = String(
                node.getHeaderStyles()
              );
            return output;
          },
        }),
        domOverride([TableNode], {
          $getDOMSlot(_node, _element, $next) {
            const slot = $next();
            const table = slot.element;
            const totals = readTableFigures()?.totalsOf(table);
            return totals ? slot.withAfter(totals) : slot;
          },
        }),
      ],
    }),
  ],
  html: { import: readWithRules('looks', lookTags) },
  register: registerBlockStyles,
});

/** Called when the host's `blockStyles` or the language change. */
export function setOfferedStyles(
  editor: LexicalEditor,
  styles: BlockStyles | undefined,
  totalLabel: string
): void {
  totalLabels.set(editor, totalLabel);
  offerBlockStyles(editor, styles, () => codeLinesFor(editor)?.drawAll());
}
