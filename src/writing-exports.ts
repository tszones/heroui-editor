/**
 * Public names from the part of the editor that loads on demand. Each is a
 * constant, not `export … from`: esbuild follows a re-export and would put the
 * whole part in the first download of every page, used or not.
 */

import { EmojiMenu as emojiMenu } from './emoji-menu.tsx';
import { EmptyDocument as emptyDocument } from './empty-document-panel.tsx';
import { FloatingToolbar as floatingToolbar } from './floating-toolbar.tsx';
import { MentionMenu as mentionMenu } from './mention-menu.tsx';
import { SelectionToolbar as selectionToolbar } from './selection-toolbar.tsx';
import { useSelectionToolbar as _useSelectionToolbar } from './selection-toolbar-context.tsx';
import {
  SelectionCommentButton as commentButton,
  SelectionLinkButton as linkButton,
  SelectionMoreMenu as moreMenu,
} from './selection-toolbar-controls.tsx';
import { SlashMenu as slashMenu } from './slash-menu.tsx';
import {
  SlashMenuList as slashMenuList,
  SlashMenuOption as slashMenuOption,
  SlashMenuPopover as slashMenuPopover,
  SlashMenuSection as slashMenuSection,
} from './slash-menu-parts.tsx';
import { useSlashMenu as _useSlashMenu } from './slash-menu-state.tsx';
import { SuggestionMenus as suggestionMenus } from './trigger-menus.tsx';

export const EmojiMenu = emojiMenu;
export const EmptyDocument = emptyDocument;
export const MentionMenu = mentionMenu;
export const FloatingToolbar = floatingToolbar;
export const SelectionToolbar = selectionToolbar;
export const useSelectionToolbar = _useSelectionToolbar;
export const SelectionCommentButton = commentButton;
export const SelectionLinkButton = linkButton;
export const SelectionMoreMenu = moreMenu;
export const SlashMenu = slashMenu;
export const SlashMenuList = slashMenuList;
export const SlashMenuOption = slashMenuOption;
export const SlashMenuPopover = slashMenuPopover;
export const SlashMenuSection = slashMenuSection;
export const TriggerMenuList = slashMenuList;
export const TriggerMenuOption = slashMenuOption;
export const TriggerMenuPopover = slashMenuPopover;
export const TriggerMenuSection = slashMenuSection;
export const useSlashMenu = _useSlashMenu;
export const SuggestionMenus = suggestionMenus;
