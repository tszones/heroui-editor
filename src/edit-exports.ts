/**
 * Public names from the part of the editor that loads on demand. Each is a
 * constant, not `export … from`: esbuild follows a re-export and would put the
 * whole part in the first download of every page, used or not.
 */

import {
  insertBlockAfter as _insertBlockAfter,
  insertBlockAtSelection as _insertBlockAtSelection,
} from './block-insert.ts';
import { setBlockType as _setBlockType } from './block-type-command.ts';
import { insertImage as _insertImage } from './image-insert-command.ts';
import {
  $escapeLaneStart as _$escapeLaneStart,
  $moveBetweenLanes as _$moveBetweenLanes,
  registerSplitBlock as _registerSplitBlock,
} from './split-block-keys.ts';

export const insertBlockAfter = _insertBlockAfter;
export const insertBlockAtSelection = _insertBlockAtSelection;
export const setBlockType = _setBlockType;
export const insertImage = _insertImage;
export const $escapeLaneStart = _$escapeLaneStart;
export const $moveBetweenLanes = _$moveBetweenLanes;
export const registerSplitBlock = _registerSplitBlock;
