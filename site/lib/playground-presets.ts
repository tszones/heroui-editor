import type { BuilderBlockId } from './builder-blocks.ts';
import type { EditorKind, PlaygroundConfig } from './playground-types.ts';

/** What each kind starts with. */
export const startBlocks = {
  document: ['headings', 'lists', 'links'],
  chat: ['lists', 'links', 'quotes', 'codeBlocks'],
} as const satisfies Partial<Record<EditorKind, readonly BuilderBlockId[]>>;

export const writingConfig: PlaygroundConfig = {
  kind: 'full',
  blocks: startBlocks.document,
  styles: [],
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

/** Another kind keeps the chosen blocks, unless nobody has chosen any yet. */
export function withKind(
  config: PlaygroundConfig,
  kind: EditorKind
): PlaygroundConfig {
  const isUntouched = Object.values(startBlocks).some(
    (start) => start.join() === config.blocks.join()
  );
  return {
    ...config,
    kind,
    blocks: isUntouched && kind !== 'full' ? startBlocks[kind] : config.blocks,
    toolbar: kind !== 'chat',
  };
}

/** Links such as `?preset=chat`; the page offers these two as kinds. */
const kindPresets = (['document', 'chat'] as const).map((id) => ({
  id,
  config: withKind(writingConfig, id),
}));

export function findPreset(
  id: string | null | undefined
): { id: string; config: PlaygroundConfig } | undefined {
  return [...playgroundPresets, ...kindPresets].find(
    (preset) => preset.id === id
  );
}
