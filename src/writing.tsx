import { registerMarkdownShortcuts } from '@lexical/markdown';
import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor, NodeKey } from 'lexical';
import { registerChangeAnnouncer } from './announce-changes.ts';
import { registerWholeBlockPaste } from './block-paste.ts';
import { registerCaretInView } from './caret-in-view.ts';
import { registerCodeKeyboard } from './code-keyboard.ts';
import { markdownRules } from './defined-markdown.ts';
import { registerCaptionLines } from './image-caption-paste.ts';
import { registerTyping } from './lane-shortcuts.ts';
import { letteredListRule } from './list-numbering-rule.ts';
import { typingRules } from './markdown-limits.ts';
import { registerMarkdownPaste } from './markdown-paste.ts';
import { registerBlockPaste, registerPasteInCell } from './paste-insert.ts';
import { replayTyping } from './replay-typing.ts';
import { registerTablePaste } from './table-paste.ts';

/**
 * Everything a page needs once somebody starts to write: Markdown while typing
 * and pasting, the slash and suggestion menus, the selection toolbar, what a
 * screen reader hears about a change, and the controls that follow the pointer
 * over blocks and tables.
 * Import it through `writing-on-demand.tsx`, never directly.
 */
export { BlockContextMenu } from './block-context-menu.tsx';
export { BlockStyleCorner } from './block-style-corner.tsx';
export { BlockTools } from './block-tools.tsx';
export { CaptionField } from './caption-field.tsx';
export { dockOnKeyboard } from './keyboard-dock.ts';
export { TableCellMenu } from './table-cell-menu.tsx';
export { TableTools } from './table-tools.tsx';
export { WritingMenus } from './writing-menus.tsx';

export function registerWriting(
  editor: LexicalEditor,
  typed: ReadonlySet<NodeKey>
): () => void {
  const rules = markdownRules(editor).filter(
    (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
  );
  return mergeRegister(
    registerChangeAnnouncer(editor),
    registerTyping(editor, typingRules(editor, rules)),
    registerMarkdownShortcuts(editor, [letteredListRule]),
    registerWholeBlockPaste(editor),
    registerTablePaste(editor),
    registerBlockPaste(editor),
    registerPasteInCell(editor),
    registerMarkdownPaste(editor, rules),
    registerCaptionLines(editor),
    registerCaretInView(editor),
    registerCodeKeyboard(editor),
    replayTyping(editor, typed)
  );
}
