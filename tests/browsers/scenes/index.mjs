import { announcements } from './announcements.mjs';
import { code } from './code.mjs';
import { comments } from './comments.mjs';
import { composition } from './composition.mjs';
import { drag } from './drag.mjs';
import { finger } from './finger.mjs';
import { history } from './history.mjs';
import { keyboard } from './keyboard.mjs';
import { links } from './links.mjs';
import { objects } from './objects.mjs';
import { pageScroll } from './page-scroll.mjs';
import { paste } from './paste.mjs';
import { phoneKeyboard } from './phone-keyboard.mjs';
import { rightToLeft } from './right-to-left.mjs';
import { screenKeyboard } from './screen-keyboard.mjs';
import { selection } from './selection.mjs';
import { shortcuts } from './shortcuts.mjs';
import { slash } from './slash.mjs';
import { suggestions } from './suggestions.mjs';
import { table } from './table.mjs';
import { toolbar } from './toolbar.mjs';
import { touch } from './touch.mjs';
import { typing } from './typing.mjs';
import { zoom } from './zoom.mjs';

export const scenes = [
  typing,
  composition,
  selection,
  toolbar,
  slash,
  history,
  paste,
  drag,
  table,
  code,
  links,
  objects,
  comments,
  suggestions,
  rightToLeft,
  zoom,
  pageScroll,
  touch,
  phoneKeyboard,
  keyboard,
  announcements,
  shortcuts,
  screenKeyboard,
  finger,
];
