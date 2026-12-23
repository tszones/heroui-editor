import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import { eventFiles, mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_HIGH,
  type LexicalEditor,
  PASTE_COMMAND,
} from 'lexical';
import type { CommandDefinition } from './define-command.ts';
import { whileWriting } from './writing-on-demand.tsx';

/** The rules of `accept` on a file input: `.docx`, `image/*` or `text/csv`. */
export function takesFile(
  accept: string,
  { name, type }: Pick<File, 'name' | 'type'>
): boolean {
  return accept
    .toLowerCase()
    .split(',')
    .map((rule) => rule.trim())
    .some((rule) =>
      rule.startsWith('.')
        ? name.toLowerCase().endsWith(rule)
        : rule.endsWith('/*')
          ? type.startsWith(rule.slice(0, -1))
          : rule !== '' && type === rule
    );
}

/** Runs the first command that takes a file. Returns the files left over. */
function runWith(
  editor: LexicalEditor,
  commands: readonly CommandDefinition[],
  files: readonly File[]
): File[] {
  let left = [...files];
  for (const command of commands) {
    const { accept } = command;
    const own = left.filter((file) => accept && takesFile(accept, file));
    if (!own.length) continue;
    left = left.filter((file) => !own.includes(file));
    // After this command, so the caret is where the files were dropped.
    queueMicrotask(() =>
      whileWriting(editor, (part) => part.runCommand(editor, command, own))
    );
  }
  return left;
}

/** Commands with `accept` also run for files that are dropped or pasted. */
export function registerCommandFiles(
  editor: LexicalEditor,
  commands: readonly CommandDefinition[]
): () => void {
  if (!commands.some(({ accept }) => accept)) return () => undefined;
  const take = (files: readonly File[]) => {
    if (!editor.isEditable()) return false;
    const left = runWith(editor, commands, files);
    if (left.length === files.length) return false;
    // The rest goes to uploads, as if it had come alone.
    if (left.length) editor.dispatchCommand(DRAG_DROP_PASTE, left);
    return true;
  };
  return mergeRegister(
    editor.registerCommand(DRAG_DROP_PASTE, take, COMMAND_PRIORITY_HIGH),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const [, files, hasText] = eventFiles(event);
        if (hasText || !take(files)) return false;
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_HIGH
    )
  );
}
