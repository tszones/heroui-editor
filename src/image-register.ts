import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { watchBleed } from './image-bleed.ts';
import { $adoptPlainCaption } from './image-caption.ts';
import { $liftImage } from './image-lift.ts';
import { ImageNode } from './image-node.tsx';
import { registerImageRows } from './image-row-view.ts';
import { registerImageSelection } from './image-selection.ts';
import { registerImageWritingOnDemand } from './image-writing-on-demand.ts';

/** Everything an image does in the document besides drawing itself. */
export function registerImages(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(ImageNode, $liftImage),
    editor.registerNodeTransform(ImageNode, $adoptPlainCaption),
    registerImageSelection(editor),
    registerImageWritingOnDemand(editor),
    registerImageRows(editor),
    editor.registerRootListener((root) => (root ? watchBleed(root) : undefined))
  );
}
