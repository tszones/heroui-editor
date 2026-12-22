import type { PlaygroundConfig } from './playground-types.ts';

export const writingConfig: PlaygroundConfig = {
  toolbar: true,
  toolbarVariant: 'full',
  toolbarPosition: 'top',
  tableVariant: 'default',
  selectionToolbarVariant: 'default',
  headingVariant: 'default',
  headingLevels: '1-4',
  headingLinks: false,
  fullscreen: false,
  slashMenuVariant: 'default',
  slashMenu: true,
  selectionToolbar: true,
  comments: false,
  blockHandle: true,
  tableHoverActions: true,
  codeBlockWrap: true,
  statusBar: true,
  readOnly: false,
  emoji: true,
  textPatterns: true,
  contextMenu: true,
  extendedNodes: true,
  embeds: true,
  equations: true,
  dictation: false,
  mentions: true,
  completions: true,
  uploadImage: true,
  imageUploadTarget: 'local',
  uploadFile: false,
  suggestionsPanel: false,
  maxLength: null,
  placeholder: '',
  locale: 'inherit',
};

export const playgroundPresets = [
  { id: 'writing', config: writingConfig },
  {
    id: 'full',
    config: {
      ...writingConfig,
      comments: true,
      suggestionsPanel: true,
      dictation: true,
    },
  },
  {
    id: 'minimal',
    config: {
      ...writingConfig,
      toolbar: false,
      slashMenu: false,
      selectionToolbar: false,
      blockHandle: false,
      tableHoverActions: false,
      statusBar: false,
      emoji: false,
      textPatterns: false,
      contextMenu: false,
      extendedNodes: false,
      embeds: false,
      equations: false,
      mentions: false,
      completions: false,
      uploadImage: false,
      comments: false,
      suggestionsPanel: false,
    },
  },
  {
    id: 'comments',
    config: { ...writingConfig, comments: true },
  },
  {
    id: 'readonly',
    config: { ...writingConfig, readOnly: true },
  },
  {
    id: 'compact',
    config: {
      ...writingConfig,
      toolbarVariant: 'compact',
      blockHandle: false,
      statusBar: false,
      contextMenu: false,
      textPatterns: false,
      mentions: false,
      completions: false,
      embeds: false,
      uploadImage: false,
    },
  },
  {
    id: 'toolbar-top',
    config: {
      ...writingConfig,
      toolbarVariant: 'full',
      toolbarPosition: 'top',
      blockHandle: false,
      statusBar: false,
      contextMenu: false,
      textPatterns: false,
    },
  },
  {
    id: 'toolbar-bottom',
    config: {
      ...writingConfig,
      toolbarVariant: 'full',
      toolbarPosition: 'bottom',
      blockHandle: false,
      statusBar: false,
      contextMenu: false,
      textPatterns: false,
    },
  },
] as const satisfies readonly {
  id: string;
  config: PlaygroundConfig;
}[];
export type PlaygroundPresetId = (typeof playgroundPresets)[number]['id'];
export type PlaygroundPreset = (typeof playgroundPresets)[number];

export const defaultPlaygroundConfig = writingConfig;

export function findPreset(
  id: string | null | undefined
): PlaygroundPreset | undefined {
  return playgroundPresets.find((preset) => preset.id === id);
}
