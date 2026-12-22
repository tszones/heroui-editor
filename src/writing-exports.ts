/**
 * Public names from the part of the editor that loads on demand. Each is a
 * constant, not `export … from`: esbuild follows a re-export and would put the
 * whole part in the first download of every page, used or not.
 */

import { EmojiMenu as emojiMenu } from './emoji-menu.tsx';
import { EmptyDocument as emptyDocument } from './empty-document-panel.tsx';
import { EditorSelectionToolbar as editorSelectionToolbar } from './floating-toolbar.tsx';
import { MentionMenu as mentionMenu } from './mention-menu.tsx';
import { SelectionToolbar as selectionToolbar } from './selection-toolbar.tsx';
import { useSelectionToolbar as _useSelectionToolbar } from './selection-toolbar-context.tsx';
import {
  SelectionCommentButton as commentButton,
  SelectionLinkButton as linkButton,
  SelectionMoreMenu as moreMenu,
} from './selection-toolbar-controls.tsx';
import { EditorSlashMenu as editorSlashMenu } from './slash-menu.tsx';
import {
  TriggerMenuList as menuList,
  TriggerMenuOption as menuOption,
  TriggerMenuPopover as menuPopover,
  TriggerMenuSection as menuSection,
} from './slash-menu-parts.tsx';
import { useSlashMenu as _useSlashMenu } from './slash-menu-state.tsx';
import { TriggerMenus as triggerMenus } from './trigger-menus.tsx';

export const EmojiMenu = emojiMenu;
export const EmptyDocument = emptyDocument;
export const MentionMenu = mentionMenu;
export const EditorSelectionToolbar = editorSelectionToolbar;
export const SelectionToolbar = selectionToolbar;
export const useSelectionToolbar = _useSelectionToolbar;
export const SelectionCommentButton = commentButton;
export const SelectionLinkButton = linkButton;
export const SelectionMoreMenu = moreMenu;
export const EditorSlashMenu = editorSlashMenu;
export const TriggerMenuList = menuList;
export const TriggerMenuOption = menuOption;
export const TriggerMenuPopover = menuPopover;
export const TriggerMenuSection = menuSection;
export const useSlashMenu = _useSlashMenu;
export const TriggerMenus = triggerMenus;
