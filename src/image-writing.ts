import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { registerHiddenCaret } from './hidden-caret.ts';
import { registerEmptyCaptions } from './image-caption-close.ts';
import { registerCaptionFocus } from './image-caption-focus.ts';
import { registerCaptionPaste } from './image-caption-paste.ts';
import { registerCaptionTyping } from './image-caption-typing.ts';
import { registerImageFiles } from './image-files.ts';
import { registerImageKeys } from './image-keys.ts';
import { ImageNode } from './image-node.tsx';
import { imageUploads } from './image-upload.ts';

export { registerPastedImageUploads } from './image-paste-upload.ts';

/**
 * What pictures need once somebody writes. Import it through
 * `image-writing-on-demand.ts`, never directly.
 */
export function registerImageWriting(editor: LexicalEditor): () => void {
  return mergeRegister(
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
    })
  );
}
