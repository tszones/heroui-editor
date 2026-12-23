import type { DOMConversionMap, DOMExportOutput } from 'lexical';
import {
  $createFootnoteNode,
  $footnoteNumberOf,
  type FootnoteNode,
} from './footnote-node.tsx';
import { htmlReaders } from './html-readers.ts';
import { htmlWriters } from './html-writers.ts';

const sup: DOMConversionMap['sup'] = (element: HTMLElement) => {
  if (
    !element.hasAttribute('data-footnote') &&
    !element.hasAttribute('data-note')
  )
    return null;
  const note =
    element.dataset.note ?? element.getAttribute('data-footnote-note') ?? '';
  return {
    priority: 4,
    conversion: () => ({
      node: $createFootnoteNode(note),
      after: () => [],
    }),
  };
};

function footnoteElement(node: FootnoteNode): DOMExportOutput {
  const number = $footnoteNumberOf(node);
  const note = node.getNote();
  const element = document.createElement('sup');
  element.className = 'footnote-ref';
  element.dataset.footnote = String(number);
  element.id = `fnref-${number}`;
  if (note.trim()) element.dataset.note = note;
  const link = document.createElement('a');
  link.href = `#fn-${number}`;
  link.textContent = String(number);
  element.appendChild(link);
  return { element };
}

/** Call it before HTML is read or written in an editor that has footnotes. */
export function provideFootnoteHtml(): void {
  htmlReaders.footnote ??= { sup };
  htmlWriters.footnote ??= footnoteElement;
}
