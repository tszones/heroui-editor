import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { registerAndroidDelete } from './android-delete.ts';
import { registerBlockShortcuts } from './block-shortcuts.ts';
import { registerComposedEnter } from './composed-enter.ts';
import { registerIosDelete } from './ios-delete.ts';
import { registerKeyboardPaste } from './keyboard-paste.ts';
import { registerLinkShortcut } from './link-field.ts';
import { registerTableFormat } from './table-format.ts';
import { registerTextShortcuts } from './text-shortcuts.ts';

/** Every formatting shortcut of the full editor. */
export function registerFormatShortcuts(editor: LexicalEditor): () => void {
  return mergeRegister(
    registerTextShortcuts(editor),
    registerBlockShortcuts(editor),
    registerLinkShortcut(editor),
    registerTableFormat(editor),
    registerIosDelete(editor),
    registerAndroidDelete(editor),
    registerKeyboardPaste(editor),
    registerComposedEnter(editor)
  );
}
