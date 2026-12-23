import type { MultilineElementTransformer } from '@lexical/markdown';
import { $createTextNode, $parseSerializedNode } from 'lexical';
import { $ensureCaption, $filledCaption } from './image-caption.ts';
import { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { imageSource } from './image-source.ts';
import { pathInFile } from './sanitize-links.ts';
import { normalizeUrl } from './url-policy.ts';

/** Markdown reads matched parentheses as part of an address. */
function hasBalancedParentheses(url: string): boolean {
  let depth = 0;
  for (const character of url) {
    if (character === '(') depth++;
    else if (character === ')' && --depth < 0) return false;
  }
  return depth === 0;
}

function address(url: string): string {
  const spaced = url.replaceAll(' ', '%20');
  return hasBalancedParentheses(spaced)
    ? spaced
    : spaced.replaceAll('(', '%28').replaceAll(')', '%29');
}

const oneLine = (text: string) => text.replace(/\s*[\n\r]+\s*/g, ' ').trim();
const unescape = (text: string) => text.replace(/\\([[\]\\"'])/g, '$1');

/**
 * A standalone image is a document block. Inline text links still use LINK.
 * `[![alt](src "caption")](link)`: the title is the caption as plain text.
 * Width, alignment and rows have no Markdown form, so they are lost.
 */
export const imageTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [ImageNode],
  regExpStart:
    /^(\[)?!\[((?:\\.|[^\]\\])*)\]\(([^\s]+?)(?:\s+"((?:\\.|[^"\\])*)"|\s+'((?:\\.|[^'\\])*)')?\)(?:\]\(([^\s]+)\))?\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    const [, bracket, altText, source, double, single, target] = startMatch;
    const src = imageSource(pathInFile(source));
    if (!src || Boolean(bracket) !== Boolean(target)) return null;
    const link = target && normalizeUrl(pathInFile(target));
    // Use the registered image class, including a host's replacement.
    const image = $parseSerializedNode({
      type: ImageNode.getType(),
      version: 1,
      src,
      altText: unescape(altText),
      ...(link && { link }),
    });
    rootNode.append(image);
    const caption = unescape(double ?? single ?? '').trim();
    if (caption && $isImageNode(image))
      $ensureCaption(image).append($createTextNode(caption));
    return [true, startLineIndex];
  },
  export(node) {
    if (!$isImageNode(node)) return null;
    const { src, altText, link } = node.getImage();
    const alt = altText.replace(/[[\]\\]/g, '\\$&').replace(/[\n\r]/g, ' ');
    const caption = oneLine($filledCaption(node)?.getTextContent() ?? '');
    const title = caption && ` "${caption.replace(/["\\]/g, '\\$&')}"`;
    const image = `![${alt}](${address(src)}${title})`;
    return link ? `[${image}](${address(link)})` : image;
  },
};
export { provideImageHtml } from './image-html-rules.ts';
