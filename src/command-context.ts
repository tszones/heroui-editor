import {
  $getRoot,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { $enterNewBlock } from './block-focus-new.ts';
import { $insertDocumentBlock } from './block-insert.ts';
import { definedBlocks } from './block-node.ts';
import { $createDefinedBlock } from './block-node-class.tsx';
import type { BlockDefinition } from './define-block.ts';
import type { CommandContext } from './define-command.ts';

/** The caret, or the end of the document when nobody has been in it. */
function $caret() {
  const selection = $getSelection();
  return $isRangeSelection(selection) ? selection : $getRoot().selectEnd();
}

export function commandContext(editor: LexicalEditor): CommandContext {
  const change = (update: () => void) => {
    if (editor.isEditable()) editor.update(update, { tag: HISTORY_PUSH_TAG });
  };
  return {
    editor,
    get selectedText() {
      return editor.read(() => $getSelection()?.getTextContent() ?? '');
    },
    insertText: (text) => change(() => $caret().insertRawText(text)),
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
        $caret();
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
