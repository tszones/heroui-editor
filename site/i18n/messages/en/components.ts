import type { StyleGroupId, StyleId } from '../../../lib/component-styles.ts';
import {
  blockSamples,
  blockStyleDescriptions,
  blockStyleNames,
} from './component-blocks.ts';
import { componentDocuments } from './component-documents.ts';
import { componentInline } from './component-inline.ts';
import { componentItems } from './component-items.ts';
import { componentPanels } from './component-panels.ts';
import { componentReady } from './component-ready.ts';

export const componentStyles = {
  metaTitle: 'Editor toolbars and slash menus for React | HeroUI Editor',
  metaDescription:
    'Toolbars, menus, panels, tables, code blocks, callouts and more for HeroUI Editor. Try each style in a live editor, then copy its source into your project.',
  title: 'Components.',
  titleAfter: ' Try one, copy it.',
  chooser: 'Selection toolbar style',
  editorLabel: 'Editable document',
  viewCode: 'View code',
  copyInstall: 'Copy install command',
  code: 'Code',
  install: 'Install',
  jump: componentPanels.jump,
  usage: 'Use',
  source: 'Source',
  setup:
    'New project? [Install the editor](/docs/installation) and [set up the CLI](/docs/source-registry#set-up-the-cli) first.',
  groups: {
    ...componentPanels.groups,
    selectionToolbars: 'Selection toolbars',
    blockMenus: 'Block type menus',
    slashMenus: 'Slash menus',
    toolbars: 'Toolbars',
    tables: 'Tables',
    codeBlocks: 'Code blocks',
    callouts: 'Callouts',
    quotes: 'Quotes',
    checklists: 'Checklists',
    numberedLists: 'Numbered lists',
    dividers: 'Dividers',
    sections: 'Collapsible sections',
    images: 'Images',
    embeds: 'Links and videos',
  } satisfies Record<StyleGroupId, string>,
  names: {
    ...componentPanels.names,
    ...blockStyleNames,
    'selection-toolbar-standard': 'Standard',
    'selection-toolbar-icon-menus': 'Icon menus',
    'selection-toolbar-two-row': 'Two rows',
    'selection-toolbar-inverse': 'Inverse',
    'selection-toolbar-review': 'Review',
    'selection-toolbar-side-rail': 'Side rail',
    'selection-toolbar-bottom-bar': 'Bottom bar',
    'selection-toolbar-minimal': 'Minimal',
    'block-menu-list': 'List',
    'block-menu-preview': 'Text styles',
    'block-menu-grid': 'Icon grid',
    'block-menu-search': 'Search',
    'block-menu-grouped': 'Groups',
    'slash-menu-list': 'Plain list',
    'slash-menu-grouped': 'Groups and recent',
    'slash-menu-preview': 'With preview',
    'slash-menu-grid': 'Icon tiles',
    'slash-menu-categories': 'Categories',
    'slash-menu-palette': 'Command palette',
    'toolbar-full': 'Full',
    'toolbar-compact': 'Compact',
    'toolbar-document': 'Two-row document',
    'toolbar-labeled': 'Labeled groups',
    'toolbar-island': 'Bottom island',
    'toolbar-swipe': 'Phone swipe',
  } satisfies Record<StyleId, string>,
  descriptions: {
    ...componentPanels.descriptions,
    ...blockStyleDescriptions,
    'selection-toolbar-standard':
      'One row that names the block type and folds extras into a menu on narrow screens.',
    'selection-toolbar-icon-menus':
      'Icon groups with a small panel each for block type, alignment and color.',
    'selection-toolbar-two-row':
      'Block types on one row and formatting on the next, without menus.',
    'selection-toolbar-inverse':
      'A short strip in the opposite color with an arrow to the selection.',
    'selection-toolbar-review':
      'Comment, propose new words, and mark text while reading a draft.',
    'selection-toolbar-side-rail':
      'A vertical rail beside the document that covers no text.',
    'selection-toolbar-bottom-bar':
      'A bar at the bottom edge with 44 px targets for phones.',
    'selection-toolbar-minimal':
      'One small button that expands into bold, italic and link.',
    'block-menu-list': 'One line per block type with icon and shortcut.',
    'block-menu-preview': 'Text styles set in their own size and weight.',
    'block-menu-grid': 'Icon tiles with arrow keys in both directions.',
    'block-menu-search': 'A field that filters block types as you type.',
    'block-menu-grouped':
      'Named groups with headings 4 to 6 in a “More headings” submenu.',
    'slash-menu-list': 'A narrow list of icons and names.',
    'slash-menu-grouped':
      'Named groups led by the blocks you used last on the page.',
    'slash-menu-preview':
      'Names on the left and the highlighted block drawn on the right.',
    'slash-menu-grid': 'Icon tiles in rows of four for all arrow keys.',
    'slash-menu-categories':
      'Kinds on the left. The left and right arrows change between them.',
    'slash-menu-palette':
      'A wide palette in the middle of the screen that shows the search.',
    'toolbar-full':
      'Every action on one row, with a menu for what does not fit.',
    'toolbar-compact':
      'Four small buttons in the corner and one menu for the rest.',
    'toolbar-document':
      'Two rows with font, size and alignment, as in a word processor.',
    'toolbar-labeled': 'Named groups with a word under every icon.',
    'toolbar-island':
      'A floating pill below the text with block types that open upwards.',
    'toolbar-swipe':
      'Three pages of 44 px controls for phones that swipe sideways.',
  } satisfies Record<StyleId, string>,
  ...componentDocuments,
  items: componentItems,
  ready: componentReady,
  inline: componentInline,
  blockSamples,
};
