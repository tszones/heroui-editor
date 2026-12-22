export {
  floatingToolbarEditorVariants,
  headingEditorVariants,
  slashMenuEditorVariants,
  tableEditorVariants,
} from 'heroui-editor';

import type {
  FloatingToolbarEditorVariant,
  HeadingEditorVariant,
  SlashMenuEditorVariant,
  TableEditorVariant,
} from 'heroui-editor';

import { editorLanguageIds } from './editor-language-names.ts';

export type PlaygroundTableVariant = TableEditorVariant;
export type PlaygroundFloatingToolbarVariant = FloatingToolbarEditorVariant;
export type PlaygroundHeadingVariant = HeadingEditorVariant;
export type PlaygroundSlashMenuVariant = SlashMenuEditorVariant;

export const editorLocaleOptions = ['inherit', ...editorLanguageIds] as const;
export type PlaygroundEditorLocale = (typeof editorLocaleOptions)[number];

export const imageUploadTargets = ['local', 'hosted'] as const;
export type PlaygroundImageUploadTarget = (typeof imageUploadTargets)[number];

export const toolbarVariants = ['full', 'compact'] as const;
export type PlaygroundToolbarVariant = (typeof toolbarVariants)[number];

export const toolbarPositions = ['top', 'bottom'] as const;
export type PlaygroundToolbarPosition = (typeof toolbarPositions)[number];

export type PlaygroundConfig = {
  toolbar: boolean;
  toolbarVariant: PlaygroundToolbarVariant;
  toolbarPosition: PlaygroundToolbarPosition;
  tableVariant: PlaygroundTableVariant;
  floatingToolbarVariant: PlaygroundFloatingToolbarVariant;
  headingVariant: PlaygroundHeadingVariant;
  slashMenuVariant: PlaygroundSlashMenuVariant;
  slashMenu: boolean;
  floatingToolbar: boolean;
  comments: boolean;
  blockHandle: boolean;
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
  suggestionsPanel: boolean;
  maxLength: number | null;
  placeholder: string;
  locale: PlaygroundEditorLocale;
};

export const booleanConfigKeys = [
  'toolbar',
  'slashMenu',
  'floatingToolbar',
  'comments',
  'blockHandle',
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
  'suggestionsPanel',
] as const;
export type BooleanConfigKey = (typeof booleanConfigKeys)[number];

/** Keys whose insert action depends on the extended node schema. */
export const extendedNodeKeys = [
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
      'floatingToolbar',
      'blockHandle',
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
      'comments',
      'suggestionsPanel',
    ] as const,
  },
] as const;
