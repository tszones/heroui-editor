/**
 * Public names from the part of the editor that loads on demand. Each is a
 * constant, not `export … from`: esbuild follows a re-export and would put the
 * whole part in the first download of every page, used or not.
 */

import { measureAreas as _measureAreas } from './block-boxes.ts';
import { copyBlocks as _copyBlocks } from './block-clipboard.ts';
import { trackBlockDrag as _trackBlockDrag } from './block-drag-gesture.ts';
import { dropBlocks as _dropBlocks } from './block-drop.ts';
import {
  convertBlocks as _convertBlocks,
  deleteBlocks as _deleteBlocks,
  duplicateBlocks as _duplicateBlocks,
  moveBlocksBy as _moveBlocksBy,
  paintBlocks as _paintBlocks,
} from './block-edit.ts';
import { indentBlocks as _indentBlocks } from './block-indent.ts';
import { bindBlockMarquee as _bindBlockMarquee } from './block-marquee.ts';
import { searchBlockMenu as _searchBlockMenu } from './block-menu-filter.ts';
import { isActionMenu as _isActionMenu } from './block-menu-model.ts';
import {
  moveBlock as _moveBlock,
  moveBlockBy as _moveBlockBy,
} from './block-move.ts';
import { readSelectedBlockKeys as _readSelectedBlockKeys } from './block-range.ts';
import {
  clearBlockSelection as _clearBlockSelection,
  readBlockSelection as _readBlockSelection,
  selectBlocks as _selectBlocks,
  MARK_BLOCKS_COMMAND as markBlocksCommand,
} from './block-selection.ts';
import { registerBlockSelection as _registerBlockSelection } from './block-selection-keys.ts';
import { useBlockMenu as _useBlockMenu } from './use-block-menu.ts';

export const measureAreas = _measureAreas;
export const copyBlocks = _copyBlocks;
export const convertBlocks = _convertBlocks;
export const deleteBlocks = _deleteBlocks;
export const duplicateBlocks = _duplicateBlocks;
export const moveBlocksBy = _moveBlocksBy;
export const paintBlocks = _paintBlocks;
export const indentBlocks = _indentBlocks;
export const bindBlockMarquee = _bindBlockMarquee;
export const searchBlockMenu = _searchBlockMenu;
export const isActionMenu = _isActionMenu;
export const moveBlock = _moveBlock;
export const moveBlockBy = _moveBlockBy;
export const readSelectedBlockKeys = _readSelectedBlockKeys;
export const clearBlockSelection = _clearBlockSelection;
export const readBlockSelection = _readBlockSelection;
export const selectBlocks = _selectBlocks;
export const MARK_BLOCKS_COMMAND = markBlocksCommand;
export const registerBlockSelection = _registerBlockSelection;
export const useBlockMenu = _useBlockMenu;
export const dropBlocks = _dropBlocks;
export const trackBlockDrag = _trackBlockDrag;
