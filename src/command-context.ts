import { $getSelection, HISTORY_PUSH_TAG, type LexicalEditor } from 'lexical';
import { $enterNewBlock } from './block-focus-new.ts';
import { $insertDocumentBlock } from './block-insert.ts';
import { definedBlocks } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';
import type { BlockDefinition } from './define-block.ts';
import type { CommandContext } from './define-command.ts';
import { $ensureCaret } from './ensure-selection.ts';

export function commandContext(editor: LexicalEditor): CommandContext {
  const change = (update: () => void) => {
    if (editor.isEditable()) editor.update(update, { tag: HISTORY_PUSH_TAG });
  };
  return {
    editor,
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

/** Code of the host. A mistake in it must not undo what the writer typed. */
export function runCommand(
  editor: LexicalEditor,
  command: { run(context: CommandContext): void | Promise<void> }
): void {
  const report = (error: unknown) => console.error(error);
  try {
    Promise.resolve(command.run(commandContext(editor))).catch(report);
  } catch (error) {
    report(error);
  }
}
