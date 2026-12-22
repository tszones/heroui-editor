import type { LexicalEditor, LexicalNode } from 'lexical';

import type { BlockStyle, BlockStyles } from './block-style-model.ts';
import { $styledBlockOf } from './block-style-node.ts';
import { findBlockStyle, offeredStyles } from './block-style-registry.ts';
import {
  $readBlockLook,
  type BlockLook,
  formatOptions,
} from './block-style-state.ts';
import { blockStructure } from './block-style-structure.ts';
import { $codeHost, $isCodeGroupNode } from './code-group-node.ts';

export const classTokens = (value: string | undefined) =>
  (value ?? '').split(/\s+/).filter(Boolean);

/** Classes the theme gave an element, and the ones a style put in their place. */
const swapped = new WeakMap<
  HTMLElement,
  { theme: string[]; style: string[] }
>();

/**
 * Swaps classes one by one instead of writing `className`, because Lexical and
 * selection code add their own to the same element.
 */
function swapClasses(element: HTMLElement, next: string[] | null): void {
  const current = swapped.get(element);
  if (!next && !current) return;
  const theme = current?.theme ?? classTokens(element.className);
  const { classList } = element;
  if (current) classList.remove(...current.style);
  if (!next) {
    swapped.delete(element);
    classList.add(...theme);
    return;
  }
  classList.remove(...theme);
  classList.add(...next);
  swapped.set(element, { theme, style: next });
}

/** Sets an attribute, or removes it when the value is empty. */
export function setAttribute(
  element: HTMLElement,
  name: string,
  value: string
) {
  if (!value) element.removeAttribute(name);
  else if (element.getAttribute(name) !== value)
    element.setAttribute(name, value);
}

/** Grouped code takes its style and switches from the group. */
export function $effectiveLook(node: LexicalNode): BlockLook {
  const look = $readBlockLook(node);
  const host = $codeHost(node);
  return host.is(node)
    ? look
    : { ...$readBlockLook(host), caption: look.caption };
}

export interface RenderedLook {
  look: BlockLook;
  style: BlockStyle | null;
}

/** The style a node shows out of a set. Null means the built-in look. */
export function $styleAmong(
  styles: BlockStyles,
  node: LexicalNode
): BlockStyle | null {
  const block = $styledBlockOf(node);
  if (!block) return null;
  const style = findBlockStyle(styles, block, $effectiveLook(node).style);
  // A block that lost its group, or never had one, has nothing to group.
  if (style?.block === 'code' && style.group)
    return $isCodeGroupNode($codeHost(node)) ? style : null;
  return style;
}

export function $renderedLook(
  editor: LexicalEditor,
  node: LexicalNode
): RenderedLook | null {
  if (!$styledBlockOf(node)) return null;
  return {
    look: $effectiveLook(node),
    style: $styleAmong(offeredStyles(editor), node),
  };
}

const groupStructure = 'heroui-code-group relative my-4 first:mt-0 last:mb-0';

function groupClassName(style: BlockStyle | null): string | undefined {
  return style?.block === 'code' ? style.group?.className : undefined;
}

/**
 * Puts a block's style on its element in place. The element stays, so the
 * caret, the selection and the scroll position do too.
 */
export function $renderBlockLook(
  editor: LexicalEditor,
  node: LexicalNode,
  element: HTMLElement
): void {
  const block = $styledBlockOf(node);
  const rendered = $renderedLook(editor, node);
  if (!block || !rendered) {
    swapClasses(element, null);
    return;
  }
  const { look, style } = rendered;
  const group = $isCodeGroupNode(node);
  const className = group ? groupClassName(style) : style?.className;
  swapClasses(
    element,
    className
      ? [
          ...classTokens(group ? groupStructure : blockStructure[block]),
          ...classTokens(className),
        ]
      : null
  );
  // An untouched block with the built-in look keeps following `variants`.
  const named = style && (style.className || look.style === style.id);
  setAttribute(element, 'data-block-style', named ? style.id : '');
  setAttribute(element, 'data-block-options', formatOptions(look.options));
}
