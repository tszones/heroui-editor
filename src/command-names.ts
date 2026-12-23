import { first } from './first-texts.ts';
/** Names of toolbar commands and of the groups in block menus. */
export const commands = {
  ...first.commands,
  exitFullscreen: 'Exit full screen',
  insertBlock: 'Insert block',
  defaultAlignment: 'Default alignment',
  plainText: 'Plain text',
  diagram: 'Diagram',
  diagramError: 'Diagram error',
  scrollLeft: 'Scroll toolbar left',
  scrollRight: 'Scroll toolbar right',
  searchBlocks: 'Search blocks',
  moreHeadings: 'More headings',
  headings: 'Headings',
  lists: 'Lists',
  textBlocks: 'Text',
  layoutBlocks: 'Layout',
  insertBlocks: 'Insert',
  recentBlocks: 'Recent',
};
