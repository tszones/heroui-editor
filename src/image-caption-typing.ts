import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
  COMMAND_PRIORITY_NORMAL,
  CONTROLLED_TEXT_INSERTION_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { $ensureCaption } from './image-caption.ts';
import { $selectedCaption } from './image-caption-selected.ts';
import { type ImageAlign, readImageAlign } from './image-layout.ts';
import { $isImageNode } from './image-query.ts';
import { $selectedImage } from './image-selected.ts';
import { isComposingKey } from './ime.ts';
import { isApplePlatform } from './platform.ts';

/** An accent waits for the letter after it, and goes where the caret is then. */
const isAccent = ({ key }: KeyboardEvent): boolean => key === 'Dead';

const typesText = (event: KeyboardEvent): boolean =>
  event.key.length === 1 &&
  !event.metaKey &&
  ((!event.ctrlKey && (!event.altKey || isApplePlatform())) ||
    event.getModifierState('AltGraph'));

/**
 * Typing with a picture selected writes its caption. An input method gets the
 * caret in place and carries on; plain keys are inserted here, because
 * Firefox and Safari drop the first one when the caret has only just moved.
 */
function $startCaption(editor: LexicalEditor, event: KeyboardEvent): boolean {
  const composing = isComposingKey(event) || isAccent(event);
  if (!composing && !typesText(event)) return false;
  const image = $selectedImage();
  if (!image) return false;
  $ensureCaption(image).selectEnd();
  if (composing) return false;
  event.preventDefault();
  editor.dispatchCommand(CONTROLLED_TEXT_INSERTION_COMMAND, event.key);
  return true;
}

const formats: Record<string, ImageAlign> = { left: 'start', right: 'end' };

/** The toolbar's alignment moves selected images, and the one being captioned. */
function $align(format: string): boolean {
  const caption = $selectedCaption();
  const selection = $getSelection();
  const images = caption
    ? [caption.image]
    : $isNodeSelection(selection)
      ? selection.getNodes().filter($isImageNode)
      : [];
  const align = formats[format] ?? readImageAlign(format);
  if (align) for (const image of images) image.setImage({ align });
  return images.length > 0;
}

/** Typing on a selected picture, and the toolbar's alignment for pictures. */
export function registerCaptionTyping(editor: LexicalEditor): () => void {
  return mergeRegister(
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      (event) => editor.isEditable() && $startCaption(editor, event),
      // Before Lexical's own rule, which types below the picture.
      COMMAND_PRIORITY_NORMAL
    ),
    editor.registerCommand(FORMAT_ELEMENT_COMMAND, $align, COMMAND_PRIORITY_LOW)
  );
}
