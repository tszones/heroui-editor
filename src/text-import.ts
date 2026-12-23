import {
  $isTextNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type LexicalNode,
  TextNode,
} from 'lexical';
import { fontSizes } from './text-style.ts';

const isOwnSize = (value: string) => fontSizes.some(({ id }) => id === value);

const properties = ['color', 'background-color', 'font-family', 'font-size'];

/**
 * Colors and fonts chosen in this editor are theme variables. Literal values
 * come from other pages and would not follow the theme. The sizes of the menu
 * are the exception: they are `rem` values.
 */
export function readThemeStyle(style: CSSStyleDeclaration): string {
  return properties
    .map((name) => [name, style.getPropertyValue(name)])
    .filter(
      ([name, value]) =>
        value.includes('var(--') ||
        (name === 'font-size' && value !== '' && isOwnSize(value))
    )
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ');
}

function withThemeStyle(
  output: DOMConversionOutput | null,
  added: string
): DOMConversionOutput {
  const base = output ?? { node: null };
  return {
    ...base,
    forChild(child: LexicalNode, parent) {
      const node = base.forChild ? base.forChild(child, parent) : child;
      // An inner element has already set its own style, which comes last.
      if ($isTextNode(node))
        node.setStyle(`${added} ${node.getStyle()}`.trim());
      return node;
    },
  };
}

const textTags = [
  'span',
  'b',
  'strong',
  'i',
  'em',
  'u',
  's',
  'code',
  'mark',
  'sub',
  'sup',
];

function convertStyledText(element: HTMLElement) {
  const added = readThemeStyle(element.style);
  if (!added) return null;
  // Lexical defines this converter when the first editor registers the node.
  const original = TextNode.importDOM?.()?.[element.tagName.toLowerCase()];
  const conversion = original?.(element)?.conversion;
  return {
    priority: 1 as const,
    conversion: (node: HTMLElement) =>
      withThemeStyle(conversion?.(node) ?? null, added),
  };
}

const importStyledText: DOMConversionMap = Object.fromEntries(
  textTags.map((tag) => [tag, convertStyledText])
);

/** Reads back the text styles that this editor writes to HTML. */
export const themeStyleImport = { import: importStyledText };
