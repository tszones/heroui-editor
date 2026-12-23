/** Made by `bun scripts/rename-api.ts`. Change scripts/rename-api/names.ts. */

import { type BlockId, blockIds } from './block-access.ts';
import { moveBlocks } from './block-edit.ts';
import { getSelectedBlockKeys } from './block-runs.ts';
import { getBlockSelection } from './block-selection.ts';
import { setBlockSwitch } from './block-style-commands.ts';
import type { BlockSwitch } from './block-style-model.ts';
import { setBlockType } from './block-type-command.ts';
import type { CommandMenuItem } from './command-menu.tsx';
import { getCommentThreads } from './comment-commands.ts';
import { renamed } from './deprecation.ts';
import {
  type SelectionToolbarEditorVariant,
  selectionToolbarEditorVariants,
} from './editor-variant-model.ts';
import { EditorFindPanel } from './find-replace.tsx';
import { EditorSelectionToolbar } from './floating-toolbar.tsx';
import { setLink } from './link-url.ts';
import { EditorSlashMenu } from './slash-menu.tsx';
import {
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  TriggerMenuSection,
} from './slash-menu-parts.tsx';
import { SuggestionsPanel } from './suggestion-panel.tsx';
import {
  $getPendingSuggestions,
  acceptAllSuggestions,
  rejectAllSuggestions,
} from './suggestion-resolve.ts';
import type { SuggestedBlockType, SuggestedEdit } from './suggestion-types.ts';
import { setTextStyle } from './text-style-command.ts';
import { getBlockText } from './use-block-content.ts';
import { getCodeSource } from './use-code-block.ts';

/** @deprecated Use `getCommentThreads`. */
export const readCommentThreads = /* @__PURE__ */ renamed(
  'readCommentThreads',
  'getCommentThreads',
  getCommentThreads
);
/** @deprecated Use `getBlockSelection`. */
export const readBlockSelection = /* @__PURE__ */ renamed(
  'readBlockSelection',
  'getBlockSelection',
  getBlockSelection
);
/** @deprecated Use `getSelectedBlockKeys`. */
export const readSelectedBlockKeys = /* @__PURE__ */ renamed(
  'readSelectedBlockKeys',
  'getSelectedBlockKeys',
  getSelectedBlockKeys
);
/** @deprecated Use `getBlockText`. */
export const readBlockText = /* @__PURE__ */ renamed(
  'readBlockText',
  'getBlockText',
  getBlockText
);
/** @deprecated Use `getCodeSource`. */
export const readCodeSource = /* @__PURE__ */ renamed(
  'readCodeSource',
  'getCodeSource',
  getCodeSource
);
/** @deprecated Use `$getPendingSuggestions`. */
export const $readPendingSuggestions = /* @__PURE__ */ renamed(
  '$readPendingSuggestions',
  '$getPendingSuggestions',
  $getPendingSuggestions
);
/** @deprecated Use `setBlockType`. */
export const applyBlockType = /* @__PURE__ */ renamed(
  'applyBlockType',
  'setBlockType',
  setBlockType
);
/** @deprecated Use `setTextStyle`. */
export const applyTextStyle = /* @__PURE__ */ renamed(
  'applyTextStyle',
  'setTextStyle',
  setTextStyle
);
/** @deprecated Use `setLink`. */
export const applyLink = /* @__PURE__ */ renamed(
  'applyLink',
  'setLink',
  setLink
);
/** @deprecated Use `setBlockSwitch`. */
export const setBlockOption = /* @__PURE__ */ renamed(
  'setBlockOption',
  'setBlockSwitch',
  setBlockSwitch
);
/** @deprecated Use `moveBlocks`. */
export const moveBlocksBy = /* @__PURE__ */ renamed(
  'moveBlocksBy',
  'moveBlocks',
  moveBlocks
);
/** @deprecated Use `EditorSelectionToolbar`. */
export const FloatingToolbar = /* @__PURE__ */ renamed(
  'FloatingToolbar',
  'EditorSelectionToolbar',
  EditorSelectionToolbar
);
/** @deprecated Use `EditorFindPanel`. */
export const FindReplace = /* @__PURE__ */ renamed(
  'FindReplace',
  'EditorFindPanel',
  EditorFindPanel
);
/** @deprecated Use `EditorSlashMenu`. */
export const SlashMenu = /* @__PURE__ */ renamed(
  'SlashMenu',
  'EditorSlashMenu',
  EditorSlashMenu
);
/** @deprecated Use `SuggestionsPanel`. */
export const DiffReviewPanel = /* @__PURE__ */ renamed(
  'DiffReviewPanel',
  'SuggestionsPanel',
  SuggestionsPanel
);
/** @deprecated Use `acceptAllSuggestions`. */
export const acceptAll = /* @__PURE__ */ renamed(
  'acceptAll',
  'acceptAllSuggestions',
  acceptAllSuggestions
);
/** @deprecated Use `rejectAllSuggestions`. */
export const rejectAll = /* @__PURE__ */ renamed(
  'rejectAll',
  'rejectAllSuggestions',
  rejectAllSuggestions
);
/** @deprecated Use `TriggerMenuPopover`. */
export const SlashMenuPopover = /* @__PURE__ */ renamed(
  'SlashMenuPopover',
  'TriggerMenuPopover',
  TriggerMenuPopover
);
/** @deprecated Use `TriggerMenuList`. */
export const SlashMenuList = /* @__PURE__ */ renamed(
  'SlashMenuList',
  'TriggerMenuList',
  TriggerMenuList
);
/** @deprecated Use `TriggerMenuOption`. */
export const SlashMenuOption = /* @__PURE__ */ renamed(
  'SlashMenuOption',
  'TriggerMenuOption',
  TriggerMenuOption
);
/** @deprecated Use `TriggerMenuSection`. */
export const SlashMenuSection = /* @__PURE__ */ renamed(
  'SlashMenuSection',
  'TriggerMenuSection',
  TriggerMenuSection
);
/** @deprecated Use `blockIds`. */
export const editorBlocks = blockIds;
/** @deprecated Use `selectionToolbarEditorVariants`. */
export const floatingToolbarEditorVariants = selectionToolbarEditorVariants;
/** @deprecated Use `CommandMenuItem`. */
export type EditorCommand = CommandMenuItem;
/** @deprecated Use `BlockSwitch`. */
export type BlockOption = BlockSwitch;
/** @deprecated Use `BlockId`. */
export type EditorBlock = BlockId;
/** @deprecated Use `SuggestedBlockType`. */
export type DiffBlockType = SuggestedBlockType;
/** @deprecated Use `SuggestedEdit`. */
export type DiffEdit = SuggestedEdit;
/** @deprecated Use `SelectionToolbarEditorVariant`. */
export type FloatingToolbarEditorVariant = SelectionToolbarEditorVariant;
