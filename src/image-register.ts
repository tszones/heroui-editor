import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { watchBleed } from './image-bleed.ts';
import { $adoptPlainCaption } from './image-caption.ts';
import { registerEmptyCaptions } from './image-caption-close.ts';
import { registerCaptionFocus } from './image-caption-focus.ts';
import { registerCaptionPaste } from './image-caption-paste.ts';
import { registerCaptionTyping } from './image-caption-typing.ts';
import { registerImageFiles } from './image-files.ts';
import { registerImageKeys } from './image-keys.ts';
import { $liftImage } from './image-lift.ts';
import { ImageNode } from './image-node.tsx';
import { registerImageRows } from './image-row-view.ts';
import {
  registerHiddenCaret,
  registerImageSelection,
} from './image-selection.ts';
import { imageUploads } from './image-upload.ts';

/** Everything an image does in the document besides drawing itself. */
export function registerImages(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerNodeTransform(ImageNode, $liftImage),
    editor.registerNodeTransform(ImageNode, $adoptPlainCaption),
    registerImageSelection(editor),
    registerHiddenCaret(editor),
    registerImageKeys(editor),
    registerCaptionTyping(editor),
    registerCaptionPaste(editor),
    registerCaptionFocus(editor),
    registerEmptyCaptions(editor),
    registerImageFiles(editor),
    imageUploads(editor).register(),
    editor.registerMutationListener(ImageNode, (changes) => {
      for (const [key, change] of changes)
        if (change !== 'destroyed') imageUploads(editor).connect(key);
    }),
    registerImageRows(editor),
    editor.registerRootListener((root) => (root ? watchBleed(root) : undefined))
  );
}
