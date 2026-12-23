import { $generateNodesFromDOM } from '@lexical/html';
import type { MultilineElementTransformer } from '@lexical/markdown';
import { $getEditor } from 'lexical';
import { $filledCaption } from './image-caption.ts';
import { $exportImage } from './image-html.ts';
import { provideImageHtml } from './image-html-rules.ts';
import { hasImageLayout } from './image-layout.ts';
import { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { $rowPlace } from './image-row.ts';

/** An image Markdown cannot describe, as one line of HTML. */
export const figureTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [ImageNode],
  regExpStart: /^\s*<figure\b[^>]*>.*<\/figure>\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    if (typeof DOMParser === 'undefined') return null;
    const page = new DOMParser().parseFromString(startMatch[0], 'text/html');
    provideImageHtml();
    const [image, ...rest] = $generateNodesFromDOM($getEditor(), page);
    if (!$isImageNode(image) || rest.length) return null;
    rootNode.append(image);
    return [true, startLineIndex];
  },
  export(node) {
    if (!$isImageNode(node)) return null;
    const isPlain = !hasImageLayout(node.getImage()) && !$filledCaption(node);
    if (isPlain && !$rowPlace(node)) return null;
    // A line break inside an attribute would end the line, and a table reads
    // `<br>` as one between blocks of a cell.
    return $exportImage(node, $getEditor())
      .outerHTML.replace(/\n/g, '&#10;')
      .replaceAll('<br>', '<br/>');
  },
};
