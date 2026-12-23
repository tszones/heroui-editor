export {
  headingEditorVariants,
  selectionToolbarEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
} from 'heroui-editor';

import type {
  HeadingEditorVariant,
  SelectionToolbarEditorVariant,
  SlashMenuEditorVariant,
  TableEditorVariant,
} from 'heroui-editor';

import type { BuilderBlockId } from './builder-blocks.ts';
import type { StyleId } from './component-styles.ts';
import { editorLanguageIds } from './editor-language-names.ts';

export type PlaygroundTableVariant = TableEditorVariant;
export type PlaygroundSelectionToolbarVariant = SelectionToolbarEditorVariant;
export type PlaygroundHeadingVariant = HeadingEditorVariant;
export type PlaygroundSlashMenuVariant = SlashMenuEditorVariant;

export const editorLocaleOptions = ['inherit', ...editorLanguageIds] as const;
export type PlaygroundEditorLocale = (typeof editorLocaleOptions)[number];

/** First and last heading level in the menus. */
export const headingLevelRanges = ['1-3', '1-4', '1-6', '2-4'] as const;
export type PlaygroundHeadingLevels = (typeof headingLevelRanges)[number];

export const imageUploadTargets = ['local', 'hosted'] as const;
export type PlaygroundImageUploadTarget = (typeof imageUploadTargets)[number];

export const toolbarVariants = ['full', 'compact'] as const;
export type PlaygroundToolbarVariant = (typeof toolbarVariants)[number];

export const toolbarPositions = ['top', 'bottom'] as const;
export type PlaygroundToolbarPosition = (typeof toolbarPositions)[number];

/** `Editor` with everything, or `BlockEditor` with the blocks somebody chose. */
export const editorKinds = ['full', 'document', 'chat'] as const;
export type EditorKind = (typeof editorKinds)[number];

export type PlaygroundConfig = {
  kind: EditorKind;
  /** What a `document` or a `chat` can contain besides text. */
  blocks: readonly BuilderBlockId[];
  /** Copied from the Components page, at most one per group. */
  styles: readonly StyleId[];
  toolbar: boolean;
  toolbarVariant: PlaygroundToolbarVariant;
  toolbarPosition: PlaygroundToolbarPosition;
  tableVariant: PlaygroundTableVariant;
  selectionToolbarVariant: PlaygroundSelectionToolbarVariant;
  headingVariant: PlaygroundHeadingVariant;
  headingLevels: PlaygroundHeadingLevels;
  slashMenuVariant: PlaygroundSlashMenuVariant;
  slashMenu: boolean;
  selectionToolbar: boolean;
  comments: boolean;
  blockHandle: boolean;
  headingLinks: boolean;
  fullscreen: boolean;
  tableHoverActions: boolean;
  codeBlockWrap: boolean;
  statusBar: boolean;
  readOnly: boolean;
  emoji: boolean;
  textPatterns: boolean;
  contextMenu: boolean;
  extendedNodes: boolean;
  embeds: boolean;
  equations: boolean;
  dictation: boolean;
  mentions: boolean;
  completions: boolean;
  uploadImage: boolean;
  imageUploadTarget: PlaygroundImageUploadTarget;
  uploadFile: boolean;
  suggestionsPanel: boolean;
  maxLength: number | null;
  placeholder: string;
  locale: PlaygroundEditorLocale;
};

export const booleanConfigKeys = [
  'toolbar',
  'slashMenu',
  'selectionToolbar',
  'comments',
  'blockHandle',
  'headingLinks',
  'fullscreen',
  'tableHoverActions',
  'codeBlockWrap',
  'statusBar',
  'readOnly',
  'emoji',
  'textPatterns',
  'contextMenu',
  'extendedNodes',
  'embeds',
  'equations',
  'dictation',
  'mentions',
  'completions',
  'uploadImage',
  'uploadFile',
  'suggestionsPanel',
] as const;
export type BooleanConfigKey = (typeof booleanConfigKeys)[number];

/** Keys whose insert action depends on the extended node schema. */
export const extendedNodeKeys = [
  'uploadFile',
  'embeds',
  'equations',
  'comments',
  'suggestionsPanel',
] as const;

export const controlGroups = [
  {
    id: 'editing',
    keys: [
      'toolbar',
      'slashMenu',
      'selectionToolbar',
      'blockHandle',
      'headingLinks',
      'fullscreen',
      'tableHoverActions',
      'contextMenu',
      'statusBar',
      'readOnly',
    ] as const,
  },
  {
    id: 'appearance',
    keys: [] as const,
  },
  {
    id: 'writing',
    keys: [
      'emoji',
      'mentions',
      'completions',
      'textPatterns',
      'dictation',
    ] as const,
  },
  {
    id: 'blocks',
    keys: [
      'codeBlockWrap',
      'extendedNodes',
      'embeds',
      'equations',
      'uploadImage',
      'uploadFile',
      'comments',
      'suggestionsPanel',
    ] as const,
  },
] as const;

/** `'2-4'` is `[2, 3, 4]`. */
export function headingLevelList(range: PlaygroundHeadingLevels) {
  return ([1, 2, 3, 4, 5, 6] as const).filter(
    (level) => level >= Number(range[0]) && level <= Number(range[2])
  );
}
