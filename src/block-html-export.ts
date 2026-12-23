import { $getRoot, type DOMExportOutput } from 'lexical';
import { safely } from './block-data.ts';
import { blockMarkup } from './block-html.tsx';
import { type ItemPlace, noPlace } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';
import { elementsToHtml } from './reader-html.ts';

/** HTML for the clipboard and `exportHtml`. */
export function exportBlock(
  definition: BlockDefinition,
  data: object,
  place?: ItemPlace
): DOMExportOutput {
  const holdsText = (definition.content ?? 'none') !== 'none';
  const write = (from: BlockDefinition) =>
    elementsToHtml(
      blockMarkup(from, data, holdsText ? [] : null, {
        ...(place ?? noPlace),
        root: $getRoot(),
      })
    );
  // Components in `toHtml` only run here.
  const own = safely(definition, () => write(definition), null);
  const html = own ?? write({ ...definition, toHtml: undefined });
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const [element] = parsed.body.querySelectorAll<HTMLElement>('[data-block]');
  document.adoptNode(element);
  // `toHtml` may leave its children out. The text must not get lost with them.
  const body =
    element.querySelector('[data-block-content]') ??
    element.appendChild(document.createElement('div'));
  if (holdsText) body.setAttribute('data-block-content', '');
  const title = element.querySelector('[data-block-title]');
  return {
    element,
    append: (content) => {
      // The first block of a fragment is the title.
      const first = title && content.firstChild;
      if (first) title.appendChild(first);
      body.appendChild(content);
    },
  };
}
