import { $isTableNode, type TableNode } from '@lexical/table';
import type { DOMExportOutput, LexicalEditor, LexicalNode } from 'lexical';
import {
  $renderBlockLook,
  $renderedLook,
  setAttribute,
} from './block-style-dom.ts';
import { $styledBlockOf } from './block-style-node.ts';
import {
  $readBlockLook,
  type BlockLook,
  emptyLook,
  formatOptions,
  sameLook,
} from './block-style-state.ts';
import { $tableFigures } from './table-figures.ts';

/** Marks text that repeats saved data, so reading the HTML back skips it. */
export const generated = 'data-block-generated';

function generatedElement(tag: string, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.setAttribute(generated, '');
  element.textContent = text;
  return element;
}

/** Saved values go on the element that is read back, even for unknown styles. */
function writeLook(element: HTMLElement, look: BlockLook) {
  setAttribute(element, 'data-block-style', look.style);
  setAttribute(element, 'data-block-options', formatOptions(look.options));
  setAttribute(element, 'data-block-caption', look.caption);
}

/** Puts an element around another one that is already in the output. */
function wrap(element: HTMLElement, tag: string): HTMLElement {
  const wrapper = document.createElement(tag);
  element.replaceWith(wrapper);
  wrapper.appendChild(element);
  return wrapper;
}

function $totalsFooter(table: TableNode, label: string): HTMLElement {
  const footer = generatedElement('tfoot');
  footer.setAttribute('data-table-totals', '');
  const row = footer.appendChild(document.createElement('tr'));
  const { columns } = $tableFigures(table);
  const labelled = columns.findIndex(({ total }) => total === null);
  for (const [index, { total }] of columns.entries()) {
    const cell = row.appendChild(document.createElement('td'));
    cell.setAttribute('data-table-total', '');
    if (total !== null) cell.setAttribute('data-numeric', '');
    cell.textContent = total ?? (index === labelled ? label : '');
  }
  return footer;
}

/** Column labels and number columns, which styles lay the cells out with. */
function $markCells(table: TableNode, element: HTMLElement) {
  const { cells, columns } = $tableFigures(table);
  const exported = element.querySelectorAll<HTMLElement>(
    ':scope > tbody > tr > :is(td, th)'
  );
  const indexes = [...cells.values()];
  if (exported.length !== indexes.length) return;
  for (const [position, cell] of exported.entries()) {
    const column = columns[indexes[position]];
    if (column.isNumber) cell.setAttribute('data-numeric', '');
    if (column.isFocus) cell.setAttribute('data-focus', '');
    if (column.label) cell.setAttribute('data-label', column.label);
  }
}

function $finishTable(
  editor: LexicalEditor,
  table: TableNode,
  element: HTMLElement,
  totalLabel: string
) {
  const { caption, options } = $readBlockLook(table);
  $markCells(table, element);
  if (options.totals) element.appendChild($totalsFooter(table, totalLabel));
  if (caption)
    element.insertBefore(
      generatedElement('caption', caption),
      element.firstChild
    );
  // Styles are written for the box around a table, as in the editor.
  $renderBlockLook(editor, table, wrap(element, 'div'));
}

/** A file name goes above the code, a source or caption below its block. */
function $captionFigure(node: LexicalNode, element: HTMLElement, text: string) {
  const figure = wrap(element, 'figure');
  const caption = generatedElement('figcaption', text);
  if ($styledBlockOf(node) === 'code') figure.insertBefore(caption, element);
  else figure.appendChild(caption);
}

/**
 * Adds a block's style to its exported element. A block without one exports
 * exactly what it did before.
 */
export function $exportBlockLook(
  editor: LexicalEditor,
  node: LexicalNode,
  $next: () => DOMExportOutput,
  totalLabel: string
): DOMExportOutput {
  const output = $next();
  const rendered = $renderedLook(editor, node);
  const { element, after } = output;
  if (!rendered || !(element instanceof HTMLElement)) return output;
  const { look, style } = rendered;
  if (sameLook(look, emptyLook) && !style?.className) return output;
  return {
    ...output,
    after: (exported) => {
      const final = after ? after.call(node, exported) : exported;
      if (!(final instanceof HTMLElement)) return final;
      if (final !== exported && exported instanceof HTMLElement)
        exported.replaceWith(final);
      if ($isTableNode(node)) $finishTable(editor, node, final, totalLabel);
      else {
        $renderBlockLook(editor, node, final);
        if (look.caption) $captionFigure(node, final, look.caption);
      }
      writeLook(final, $readBlockLook(node));
      return null;
    },
  };
}
