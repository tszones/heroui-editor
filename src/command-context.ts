import { $getSelection, HISTORY_PUSH_TAG, type LexicalEditor } from 'lexical';
import { $enterNewBlock } from './block-enter-new.ts';
import { $insertDocumentBlock } from './block-insert.ts';
import { definedBlocks } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';
import { readNotice, showNotice } from './command-notice.ts';
import type { BlockDefinition } from './define-block.ts';
import type { CommandContext, CommandOptions } from './define-command.ts';
import { $ensureCaret } from './ensure-caret.ts';
import { insertSavedDocument } from './insert-saved-document.ts';

export function commandContext(
  editor: LexicalEditor,
  files: readonly File[] = []
): CommandContext {
  const change = (update: () => void) => {
    if (editor.isEditable()) editor.update(update, { tag: HISTORY_PUSH_TAG });
  };
  return {
    editor,
    files,
    insertDocument: (state) => insertSavedDocument(editor, state),
    notice: (text, tone = 'progress') =>
      showNotice(editor, text === null ? null : { text, tone }),
    get selectedText() {
      return editor.read(() => $getSelection()?.getTextContent() ?? '');
    },
    insertText: (text) => change(() => $ensureCaret().insertRawText(text)),
    insertBlock<Data extends object>(
      block: BlockDefinition<Data>,
      data?: Partial<Data>
    ) {
      const definition = definedBlocks(editor).find(
        ({ type }) => type === block.type
      );
      if (!definition)
        throw new Error(
          `insertBlock: the block "${block.type}" is not in the "extensions" of this editor.`
        );
      change(() => {
        $ensureCaret();
        const node = $createDefinedBlock(definition, data);
        $insertDocumentBlock(node);
        $enterNewBlock(editor, node);
      });
    },
  };
}

type Runs = Pick<CommandOptions, 'run' | 'accept'>;

/** Code of the host. A mistake in it must not undo what the writer typed. */
function run(editor: LexicalEditor, command: Runs, files?: readonly File[]) {
  const report = (error: unknown) => {
    console.error(error);
    if (readNotice(editor)?.tone === 'progress') showNotice(editor, null);
  };
  try {
    Promise.resolve(command.run(commandContext(editor, files))).catch(report);
  } catch (error) {
    report(error);
  }
}

/** Opens the file picker of the system. Closing it changes nothing. */
function askForFiles(accept: string, use: (files: File[]) => void) {
  const input = document.createElement('input');
  Object.assign(input, { type: 'file', accept, multiple: true });
  input.addEventListener('change', () => use([...(input.files ?? [])]));
  input.click();
}

export function runCommand(
  editor: LexicalEditor,
  command: Runs,
  files?: readonly File[]
): void {
  const { accept } = command;
  if (!accept || files) run(editor, command, files);
  else if (editor.isEditable())
    askForFiles(accept, (chosen) => {
      editor.focus();
      run(editor, command, chosen);
    });
}
