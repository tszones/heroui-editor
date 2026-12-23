import type { LexicalEditor } from 'lexical';
import { Minus } from 'lucide-react';
import { type ComponentProps, memo } from 'react';
import {
  AlignmentMenu as Alignment,
  IndentButtons as Indent,
} from './block-format-controls.tsx';
import { EditorBlockTypeMenu } from './block-select.tsx';
import { CodeLanguageMenu as CodeLanguage } from './document-parts-on-demand.tsx';
import { openFind } from './find-command.ts';
import { useFirstMessages } from './first-messages.tsx';
import {
  FormatButtons as Formats,
  type ShownFormats,
} from './format-buttons.tsx';
import { insertHorizontalRule } from './horizontal-rule.ts';
import { IconButton } from './icon-button.tsx';
import { InsertMenu as Insert } from './insert-button.tsx';
import {
  MoreFormats as RareFormats,
  type ShownRareFormats,
} from './more-formats.tsx';
import { OutlineMenu as Outline } from './outline-menu.tsx';
import { TableControl as Table } from './table-control.tsx';
import type { TextStyleState } from './text-style.ts';
import { TextStyleControls as TextStyles } from './text-style-controls.tsx';
import { HistoryButtons as History } from './toolbar-controls.tsx';
import {
  DocumentActions as Actions,
  ToolbarImageButton,
  ToolbarSearchButton,
} from './toolbar-groups.tsx';
import { ListButtons as Lists } from './toolbar-list-buttons.tsx';

/**
 * The controls of the toolbar. The selection changes with almost every step of
 * the caret, so each one draws again only when the part it shows is different.
 */
const showsSame =
  <Part extends object>(keys: Record<keyof Part, true>) =>
  (before: Shown<Part>, now: Shown<Part>) =>
    before.editor === now.editor &&
    (Object.keys(keys) as (keyof Part)[]).every(
      (key) => before.selection[key] === now.selection[key]
    );

interface Shown<Part> {
  editor: LexicalEditor;
  selection: Part;
}

const sameFormats = showsSame<ShownFormats>({
  bold: true,
  italic: true,
  underline: true,
  strikethrough: true,
  code: true,
});

export const FormatButtons = memo(
  Formats,
  (before: ComponentProps<typeof Formats>, now) =>
    sameFormats(before, now) && before.include?.join() === now.include?.join()
);
export const MoreFormats = memo(
  RareFormats,
  showsSame<ShownRareFormats>({
    highlight: true,
    subscript: true,
    superscript: true,
  })
);
export const TextStyleControls = memo(
  TextStyles,
  showsSame<TextStyleState>({
    fontFamily: true,
    fontSize: true,
    color: true,
    backgroundColor: true,
  })
);

export const AlignmentMenu = memo(Alignment);
export const BlockTypeMenu = memo(EditorBlockTypeMenu);
export const CodeLanguageMenu = memo(CodeLanguage);
export const DocumentActions = memo(Actions);
export const HistoryButtons = memo(History);
export const ImageButton = memo(ToolbarImageButton);
export const IndentButtons = memo(Indent);
export const InsertMenu = memo(Insert);
export const ListButtons = memo(Lists);
export const OutlineMenu = memo(Outline);
export const TableControl = memo(Table);

export const SearchButton = memo(function SearchButton({
  editor,
}: {
  editor: LexicalEditor;
}) {
  const { commands } = useFirstMessages();
  return (
    <ToolbarSearchButton
      label={commands.findReplace}
      onPress={() => openFind(editor)}
    />
  );
});

export const DividerButton = memo(function DividerButton({
  editor,
}: {
  editor: LexicalEditor;
}) {
  const { commands } = useFirstMessages();
  return (
    <IconButton
      label={commands.divider}
      icon={Minus}
      onPress={() => insertHorizontalRule(editor)}
    />
  );
});
