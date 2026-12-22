import { mergeRegister } from '@lexical/utils';
import {
  $isElementNode,
  COMMAND_PRIORITY_LOW,
  DELETE_CHARACTER_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  KEY_ARROW_DOWN_COMMAND,
  KEY_ARROW_LEFT_COMMAND,
  KEY_ARROW_RIGHT_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_ENTER_COMMAND,
  KEY_ESCAPE_COMMAND,
  KEY_TAB_COMMAND,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { $isBlankCaption, $removeCaption } from './image-caption.ts';
import { $collapsed, $isAtEdge, $isOnEdgeLine } from './image-caret.ts';
import { $continueAfter, $selectImage } from './image-commands.ts';
import {
  $getCaption,
  $isImageNode,
  $selectedCaption,
  $selectedImage,
} from './image-query.ts';
import { isComposingKey } from './ime.ts';

function $down(editor: LexicalEditor): boolean {
  const image = $selectedImage();
  const next = image && $getCaption(image);
  if (next) {
    next.selectStart();
    return true;
  }
  const current = $collapsed() && $selectedCaption();
  if (!current || !$isOnEdgeLine(editor, current.caption, 'last')) return false;
  $leaveDown(current.image);
  return true;
}

function $leaveDown(image: LexicalNode) {
  const next = image.getNextSibling();
  if ($isImageNode(next)) $selectImage(next);
  else if (next || !$isImageNode(image)) image.selectNext(0, 0);
  else $continueAfter(image);
}

function $up(editor: LexicalEditor): boolean {
  const selection = $collapsed();
  if (!selection) return false;
  const current = $selectedCaption(selection);
  if (current) {
    if (!$isOnEdgeLine(editor, current.caption, 'first')) return false;
    $selectImage(current.image);
    return true;
  }
  // From the text below, the caption is the nearest line.
  const node = selection.anchor.getNode();
  const block =
    $isElementNode(node) && !node.isInline() ? node : node.getParent();
  const above = block?.getPreviousSibling();
  const caption = above ? $getCaption(above) : null;
  if (!caption || !block || !$isOnEdgeLine(editor, block, 'first'))
    return false;
  caption.selectEnd();
  return true;
}

function $sideways(editor: LexicalEditor, key: 'left' | 'right'): boolean {
  const selection = $collapsed();
  const current = selection && $selectedCaption(selection);
  if (!current) return false;
  const root = editor.getRootElement();
  const rtl = root ? getComputedStyle(root).direction === 'rtl' : false;
  const backward = (key === 'left') !== rtl;
  if (!$isAtEdge(selection, current.caption, backward ? 'start' : 'end'))
    return false;
  if (backward) $selectImage(current.image);
  else $leaveDown(current.image);
  return true;
}

function $deleteBackward(editor: LexicalEditor, repeat: boolean): boolean {
  // Holding the key clears the caption and stops at the picture.
  if (repeat && $selectedImage()) return true;
  const selection = $collapsed();
  const current = selection && $selectedCaption(selection);
  if (!current || !$isAtEdge(selection, current.caption, 'start')) return false;
  if ($isBlankCaption(current.caption)) {
    // The caption has focus and is about to go.
    editor.getRootElement()?.focus({ preventScroll: true });
    $selectImage(current.image);
    $removeCaption(current.image);
  }
  return true;
}

function $enter(): boolean {
  const image = $selectedImage() ?? $selectedCaption()?.image;
  if (!image) return false;
  $continueAfter(image);
  return true;
}

/** Keyboard users reach the resize control from the picture. */
function focusResize(editor: LexicalEditor, image: LexicalNode): boolean {
  const handle = editor
    .getElementByKey(image.getKey())
    ?.querySelector<HTMLElement>('[data-image-handle][tabindex="0"]');
  handle?.focus({ preventScroll: true });
  return Boolean(handle);
}

function registerKeys(editor: LexicalEditor): () => void {
  const low = COMMAND_PRIORITY_LOW;
  /** Runs `act` for a plain key press and keeps the browser out of it. */
  const on =
    (act: (event: KeyboardEvent) => boolean) =>
    (event: KeyboardEvent | null) => {
      if (!event || isComposingKey(event) || event.shiftKey) return false;
      if (event.ctrlKey || event.metaKey || event.altKey) return false;
      if (!editor.isEditable() || !act(event)) return false;
      event.preventDefault();
      return true;
    };
  return mergeRegister(
    editor.registerCommand(
      KEY_ARROW_DOWN_COMMAND,
      on(() => $down(editor)),
      low
    ),
    editor.registerCommand(
      KEY_ARROW_UP_COMMAND,
      on(() => $up(editor)),
      low
    ),
    editor.registerCommand(
      KEY_ARROW_LEFT_COMMAND,
      on(() => $sideways(editor, 'left')),
      low
    ),
    editor.registerCommand(
      KEY_ARROW_RIGHT_COMMAND,
      on(() => $sideways(editor, 'right')),
      low
    ),
    editor.registerCommand(
      KEY_BACKSPACE_COMMAND,
      on(({ repeat }) => $deleteBackward(editor, repeat)),
      low
    ),
    editor.registerCommand(KEY_ENTER_COMMAND, on($enter), low),
    editor.registerCommand(
      KEY_TAB_COMMAND,
      on(() => {
        const image = $selectedImage();
        return image ? focusResize(editor, image) : false;
      }),
      low
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      on(() => {
        const current = $selectedCaption();
        if (current) $selectImage(current.image);
        return Boolean(current);
      }),
      low
    )
  );
}

/** Arrow keys, Enter, Backspace, Tab and Escape around images. */
export function registerImageKeys(editor: LexicalEditor): () => void {
  const low = COMMAND_PRIORITY_LOW;
  return mergeRegister(
    registerKeys(editor),
    // On-screen keyboards skip the key events and send these.
    editor.registerCommand(
      DELETE_CHARACTER_COMMAND,
      (backward) => backward && $deleteBackward(editor, false),
      low
    ),
    editor.registerCommand(
      INSERT_PARAGRAPH_COMMAND,
      () => ($selectedCaption() ? $enter() : false),
      low
    )
  );
}
