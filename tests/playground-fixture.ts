import {
  defaultPlaygroundConfig,
  type PlaygroundConfig,
} from '../site/lib/playground-config.ts';

/** Differs from the default in every field. */
export function fixtureConfig(): PlaygroundConfig {
  return {
    ...defaultPlaygroundConfig,
    toolbar: false,
    selectionToolbar: false,
    tableHoverActions: false,
    codeBlockWrap: false,
    comments: true,
    statusBar: false,
    emoji: false,
    extendedNodes: true,
    embeds: false,
    equations: false,
    dictation: true,
    textPatterns: false,
    contextMenu: false,
    mentions: false,
    completions: false,
    suggestionsPanel: true,
    uploadImage: false,
    imageUploadTarget: 'local',
    uploadFile: true,
    headingLevels: '2-4',
    headingLinks: true,
    fullscreen: true,
    maxLength: 120,
    placeholder: 'Write "notes"\nhere',
    locale: 'ar',
  };
}
