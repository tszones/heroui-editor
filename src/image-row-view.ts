import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { $figureOf, layOutFigure } from './image-figure.ts';
import { ImageNode } from './image-node.tsx';
import { $isImageNode } from './image-query.ts';
import { $rowOf } from './image-row.ts';
import { $getImageNode } from './image-select-query.ts';

/**
 * An image that comes, goes or changes moves the others in its row. Lexical
 * draws only the nodes that changed, so their neighbors are done here.
 */
function drawRows(editor: LexicalEditor): () => void {
  return editor.registerMutationListener(ImageNode, (mutations) => {
    editor.getEditorState().read(() => {
      const seen = new Set<string>();
      for (const [key, change] of mutations) {
        const image = change === 'destroyed' ? null : $getImageNode(key);
        if (!image || seen.has(key)) continue;
        for (const member of $rowOf(image)) {
          seen.add(member.getKey());
          const figure = editor.getElementByKey(member.getKey());
          if (figure) layOutFigure(figure, $figureOf(member));
        }
      }
    });
  });
}

/** An image that lost the one before it starts a row, or stands alone. */
function $dropLostPlace(image: ImageNode): void {
  if (image.isBeside() && !$isImageNode(image.getPreviousSibling()))
    image.setImage({ row: undefined });
}

export function registerImageRows(editor: LexicalEditor): () => void {
  return mergeRegister(
    drawRows(editor),
    editor.registerNodeTransform(ImageNode, $dropLostPlace)
  );
}
