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
] as const;

export type StyleGroupId = (typeof styleGroups)[number]['id'];
export type StyleId = (typeof styleGroups)[number]['styles'][number];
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

/** Text of a sample. Words between brackets start out selected. */
export interface StageDocument {
  heading?: string;
  body: readonly string[];
  checks?: readonly string[];
  /** Words that carry a comment, and its text. */
  comment?: { on: string; text: string; author: string };
  /** A pending change to review. */
  change?: { from: string; to: string };
}

/** Styles that need a text of their own; the rest share short samples. */
export type StageDocumentId = 'hero' | 'review' | 'article' | 'phone' | 'wide';
