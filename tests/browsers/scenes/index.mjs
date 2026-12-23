import { announcements } from './announcements.mjs';
import { code } from './code.mjs';
import { comments } from './comments.mjs';
import { composition } from './composition.mjs';
import { compositionJaKo } from './composition-ja-ko.mjs';
import { drag } from './drag.mjs';
import { finger } from './finger.mjs';
import { highContrast } from './high-contrast.mjs';
import { history } from './history.mjs';
import { keyboard } from './keyboard.mjs';
import { links } from './links.mjs';
import { objects } from './objects.mjs';
import { pageScroll } from './page-scroll.mjs';
import { paste } from './paste.mjs';
import { phoneKeyboard } from './phone-keyboard.mjs';
import { rightToLeft } from './right-to-left.mjs';
import { screenKeyboard } from './screen-keyboard.mjs';
import { scrollSpeed } from './scroll-speed.mjs';
import { selection } from './selection.mjs';
import { shortcuts } from './shortcuts.mjs';
import { slash } from './slash.mjs';
import { slashPlaces } from './slash-places.mjs';
import { slowNet } from './slow-net.mjs';
import { slowParts } from './slow-parts.mjs';
import { slowPhone } from './slow-phone.mjs';
import { suggestions } from './suggestions.mjs';
import { table } from './table.mjs';
import { tableSpeed } from './table-speed.mjs';
import { toolbar } from './toolbar.mjs';
import { touch } from './touch.mjs';
import { typing } from './typing.mjs';
import { writeDocument } from './write-document.mjs';
import { zoom } from './zoom.mjs';

export const scenes = [
  typing,
  composition,
  compositionJaKo,
  selection,
  toolbar,
  slash,
  slashPlaces,
  highContrast,
  history,
  paste,
  drag,
  table,
  tableSpeed,
  code,
  links,
  objects,
  comments,
  suggestions,
  rightToLeft,
  zoom,
  pageScroll,
  scrollSpeed,
  touch,
  phoneKeyboard,
  keyboard,
  writeDocument,
  announcements,
  shortcuts,
  screenKeyboard,
  finger,
  slowNet,
  slowParts,
  slowPhone,
];
