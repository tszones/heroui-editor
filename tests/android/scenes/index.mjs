import { blocks } from './blocks.mjs';
import { keyboard } from './keyboard.mjs';
import { pinyin } from './pinyin.mjs';
import { selection } from './selection.mjs';
import { tablet } from './tablet.mjs';
import { typing } from './typing.mjs';

export const scenes = [typing, selection, keyboard, tablet, blocks, pinyin];
