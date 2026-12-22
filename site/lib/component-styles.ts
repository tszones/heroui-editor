import { type BlockStyleId, blockStyleGroups } from './block-style-groups.ts';
import { panelGroups } from './panel-styles.ts';

/** Copyable component styles by group. Every id is also a registry name. */
export const styleGroups = [
  {
    id: 'selectionToolbars',
    styles: [
      'selection-toolbar-standard',
      'selection-toolbar-icon-menus',
      'selection-toolbar-two-row',
      'selection-toolbar-inverse',
      'selection-toolbar-review',
      'selection-toolbar-side-rail',
      'selection-toolbar-bottom-bar',
      'selection-toolbar-minimal',
    ],
  },
  {
    id: 'blockMenus',
    styles: [
      'block-menu-list',
      'block-menu-preview',
      'block-menu-grid',
      'block-menu-search',
      'block-menu-grouped',
    ],
  },
  {
    id: 'slashMenus',
    styles: [
      'slash-menu-list',
      'slash-menu-grouped',
      'slash-menu-preview',
      'slash-menu-grid',
      'slash-menu-categories',
      'slash-menu-palette',
    ],
  },
  {
    id: 'toolbars',
    styles: [
      'toolbar-full',
      'toolbar-document',
      'toolbar-labeled',
      'toolbar-compact',
      'toolbar-island',
      'toolbar-swipe',
    ],
  },
  ...panelGroups,
  ...blockStyleGroups,
] as const;

export type StyleGroupId = (typeof styleGroups)[number]['id'];
export type StyleId = (typeof styleGroups)[number]['styles'][number];
/** Toolbars and menus, which are drawn around the text. */
export type ControlStyleId = Exclude<StyleId, BlockStyleId>;
type StylesOf<Group extends StyleGroupId> = Extract<
  (typeof styleGroups)[number],
  { id: Group }
>['styles'][number];
export type ToolbarStyleId = StylesOf<'selectionToolbars'>;
export type BlockMenuStyleId = StylesOf<'blockMenus'>;
export type SlashStyleId = StylesOf<'slashMenus'>;
export type DocumentToolbarStyleId = StylesOf<'toolbars'>;

export const styleIds: readonly StyleId[] = styleGroups.flatMap(
  ({ styles }): readonly StyleId[] => styles
);

export function isStyleId(id: string): id is StyleId {
  return styleIds.some((style) => style === id);
}

/**
 * Text of a sample. Words between brackets start out selected. A line that
 * starts with `## ` or `### ` is a heading.
 */
export interface StageDocument {
  heading?: string;
  body: readonly string[];
  checks?: readonly string[];
  /** Words with a link. */
  link?: { on: string; url: string };
  /** Last line, up to where the caret waits. */
  tail?: string;
  /** A picture under the first paragraph. */
  image?: { src: string; altText: string };
  /** Text the find panel looks for. */
  query?: string;
  /** Several threads, for the comment panels. */
  comments?: readonly { on: string; text: string; author: string }[];
  /** Words that carry a comment, and its text. */
  comment?: { on: string; text: string; author: string };
  /** A pending change to review. */
  change?: { from: string; to: string };
}

/** Styles that need a text of their own; the rest share short samples. */
export type StageDocumentId =
  | 'hero'
  | 'review'
  | 'article'
  | 'phone'
  | 'wide'
  | 'link'
  | 'guide'
  | 'mention'
  | 'emoji'
  | 'color'
  | 'image'
  | 'upload'
  | 'empty';
