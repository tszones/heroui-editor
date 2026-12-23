import { $isListNode } from '@lexical/list';
import { $setState, type DOMConversion } from 'lexical';
import {
  isListNumbering,
  type ListNumbering,
  listNumberings,
} from './list-number-style.ts';
import { continuedState, numberingState } from './list-numbering.ts';

function numberingFromCss(value = ''): ListNumbering | undefined {
  const name = value
    .replace('latin', 'alpha')
    .replace(/^(?:simp|trad)-chinese-informal$/, 'cjk-ideographic');
  return Object.keys(listNumberings)
    .filter(isListNumbering)
    .find((style) => listNumberings[style] === name);
}

/** Google Docs and Word write the style on the items instead of the list. */
function numberingOf(element: HTMLElement): ListNumbering | undefined {
  const type = element.getAttribute('type');
  const item = element.querySelector<HTMLElement>(':scope > li');
  if (isListNumbering(type)) return type;
  return (
    numberingFromCss(element.dataset.numbering) ??
    numberingFromCss(element.style.listStyleType) ??
    numberingFromCss(item?.style.listStyleType)
  );
}

/** Adds the numbering of an `<ol>` to the conversion that makes the list. */
export function withNumbering(
  element: HTMLElement,
  base: DOMConversion
): DOMConversion {
  const style = numberingOf(element);
  const continued = element.hasAttribute('data-continued');
  if (!continued && (!style || style === '1')) return base;
  return {
    ...base,
    conversion: (dom) => {
      const output = base.conversion(dom);
      const list = output?.node;
      if (list && !Array.isArray(list) && $isListNode(list)) {
        if (style) $setState(list, numberingState, style);
        if (continued) $setState(list, continuedState, true);
      }
      return output;
    },
  };
}
