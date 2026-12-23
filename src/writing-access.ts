import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { announce } from './announce.ts';
import { registerTextControls } from './text-controls.ts';
import { registerTextEntry } from './text-entry.ts';
import { registerTextExit } from './text-exit.ts';

/** How Tab and Escape enter and leave the text. */
export function registerWritingAccess(editor: LexicalEditor): () => void {
  return mergeRegister(
    registerTextControls(editor),
    registerTextEntry(editor),
    registerTextExit(editor, () =>
      announce(editor, ({ announcements }) => announcements.tabLeaves)
    )
  );
}
