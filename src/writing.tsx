import { mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { registerChangeAnnouncer } from './announce-changes.ts';
import { registerWholeBlockPaste } from './block-paste.ts';
import { registerCaretInView } from './caret-in-view.ts';
import { registerClickBeside } from './click-beside.ts';
import { registerCodeKeyboard } from './code-keyboard.ts';
import { markdownRules } from './defined-markdown.ts';
import type { EarlyShortcut } from './early-shortcut.ts';
import { registerFormatLimits } from './format-limits-content.ts';
import { registerCaptionLines } from './image-caption-paste.ts';
import { registerTyping } from './lane-shortcuts.ts';
import { registerLinkPaste } from './link-paste.ts';
import { letteredListRule } from './list-numbering-rule.ts';
import { typingRules } from './markdown-limits.ts';
import { registerMarkdownPaste } from './markdown-paste.ts';
import { registerBlockPaste, registerPasteInCell } from './paste-commands.ts';
import { replayTyping } from './replay-typing.ts';
import { registerSectionLinks } from './section-links.ts';
import { registerTablePaste } from './table-paste.ts';
import { registerTableTab } from './table-tab.ts';
import { historyOf } from './undo-state.ts';
import { registerUndoSteps } from './undo-steps.ts';
import { registerWritingKeys } from './writing-keys.ts';

export { BlockContextMenu } from './block-context-menu.tsx';
/**
 * Everything a page needs once somebody starts to write: Markdown while typing
 * and pasting, the slash and suggestion menus, the selection toolbar, what a
 * screen reader hears about a change, and the controls that follow the pointer
 * over blocks and tables.
 * Import it through `writing-on-demand.tsx`, never directly.
 */
export { addItem, addItems } from './block-item-add.ts';
export { BlockSettings } from './block-settings.tsx';
export { BlockStyleCorner } from './block-style-corner.tsx';
export { BlockToolbar } from './block-toolbar.tsx';
export { BlockTools } from './block-tools.tsx';
export { setBlockType } from './block-type-command.ts';
export { CaptionField } from './caption-field.tsx';
export { runCommand } from './command-context.ts';
export { registerEmbedPaste } from './embed.ts';
export { $insertDivider } from './horizontal-rule-insert.ts';
export { dockOnKeyboard } from './keyboard-dock.ts';
export { menuIcons } from './menu-icons.ts';
export { TableCellMenu } from './table-cell-menu.tsx';
export { insertTable } from './table-insert-command.ts';
export { TableTools } from './table-tools.tsx';
export {
  moveInToolbar,
  onToolbarFocus,
  onToolbarKeyDown,
  registerToolbarShortcut,
} from './toolbar-keys.ts';
export { registerWritingAccess } from './writing-access.ts';
export { WritingMenus } from './writing-menus.tsx';

export function registerWriting(
  editor: LexicalEditor,
  typed: ReadonlySet<NodeKey>,
  added: ReadonlySet<NodeKey>,
  shortcut?: EarlyShortcut
): () => void {
  const rules = markdownRules(editor).filter(
    (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
  );
  const stop = mergeRegister(
    registerChangeAnnouncer(editor),
    registerWritingKeys(editor, added),
    registerFormatLimits(editor),
    registerTyping(editor, typingRules(editor, [...rules, letteredListRule])),
    // Before the Markdown paste, which would read marks in an address.
    registerLinkPaste(editor),
    registerWholeBlockPaste(editor),
    registerTablePaste(editor),
    registerTableTab(editor),
    registerBlockPaste(editor),
    registerPasteInCell(editor),
    registerMarkdownPaste(editor, rules),
    registerCaptionLines(editor),
    registerCaretInView(editor),
    registerClickBeside(editor),
    registerCodeKeyboard(editor),
    registerSectionLinks(editor),
    registerUndoSteps(editor, () => historyOf(editor)),
    replayTyping(editor, typed)
  );
  if (shortcut && /^Digit[0-6]$/.test(shortcut.event.code)) {
    const $block = () =>
      $getSelection()?.getNodes()[0]?.getTopLevelElement()?.getKey();
    const key = editor.read(shortcut.state, $block);
    if (key)
      editor.update(() => {
        if ($block() === key)
          editor.dispatchCommand(KEY_DOWN_COMMAND, shortcut.event);
      });
  }
  return stop;
}
