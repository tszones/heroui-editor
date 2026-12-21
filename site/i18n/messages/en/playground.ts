export const playground = {
  title: 'Playground',
  metaTitle: 'Playground | HeroUI Editor',
  description:
    'Toggle the real Editor props in a live document, then copy the matching config JSON or minimal JSX/TSX. Unsupported and source-level features are named explicitly.',
  metaDescription:
    'Configure every real HeroUI Editor capability in a live document and copy matching config JSON or TSX.',
  loading: 'Loading playground…',
  settings: 'Editor settings',
  editorLabel: 'Playground document',
  openSettings: 'Configure editor',
  closeSettings: 'Close settings',
  presets: 'Presets',
  resetConfig: 'Reset config',
  resetDocument: 'Reset document',
  presetNames: {
    writing: 'Writing',
    full: 'Full',
    minimal: 'Minimal',
    comments: 'Comments',
    readonly: 'Read only',
    compact: 'Compact',
    'toolbar-top': 'Toolbar top',
    'toolbar-bottom': 'Toolbar bottom',
  },
  groups: {
    editing: 'Editing controls',
    appearance: 'Appearance',
    writing: 'Writing tools',
    blocks: 'Blocks and schema',
  },
  controls: {
    toolbar: 'Toolbar',
    slashMenu: 'Slash menu',
    floatingToolbar: 'Floating toolbar',
    blockHandle: 'Block gutter',
    tableHoverActions: 'Table hover actions',
    codeBlockWrap: 'Code block wrapping',
    contextMenu: 'Block context menu',
    statusBar: 'Status bar',
    readOnly: 'Read only',
    emoji: 'Emoji picker',
    mentions: 'Mentions',
    completions: 'Completions',
    textPatterns: 'Topic and placeholder highlights',
    dictation: 'Dictation',
    extendedNodes: 'Extended document nodes',
    embeds: 'Media embeds',
    equations: 'Equations',
    uploadImage: 'Image upload',
    comments: 'Comments',
    suggestionsPanel: 'Suggestions review panel',
  },
  toolbarVariant: 'Toolbar style',
  toolbarVariantOptions: {
    full: 'Full',
    compact: 'Compact',
  },
  toolbarPosition: 'Toolbar position',
  toolbarPositionOptions: {
    top: 'Top',
    bottom: 'Bottom',
  },
  variantsHint:
    'Changes how tables, headings, the selection toolbar and the slash menu look. Unknown values fall back to default.',
  tableVariant: 'Table',
  tableVariantOptions: {
    default: 'Default',
    striped: 'Striped',
    minimal: 'Minimal',
    card: 'Card',
  },
  floatingToolbarVariant: 'Floating toolbar',
  floatingToolbarVariantOptions: {
    default: 'Default',
    pill: 'Pill',
    minimal: 'Minimal',
  },
  headingVariant: 'Headings',
  headingVariantOptions: {
    default: 'Default',
    editorial: 'Editorial',
    compact: 'Compact',
  },
  slashMenuVariant: 'Slash menu',
  slashMenuVariantOptions: {
    default: 'Default',
    compact: 'Compact',
    spacious: 'Spacious',
  },
  hints: {
    tableHoverActions:
      'Shows compact insert/delete row and column buttons at the edge of a hovered or focused editable table. Deleting a column asks for confirmation first. The toolbar Table actions menu stays available.',
    codeBlockWrap:
      'Wraps long lines inside code blocks. Turn off to keep each line on one line with horizontal scrolling.',
    extendedNodes:
      'Controls the document schema. Turning it off drops pull quotes, regions, equations, ruby, polls, reviews, embeds, comments and suggestions; existing extended blocks become plain text.',
    comments:
      'Adds the Comment action to the floating toolbar and shows the CommentsPanel below the document. Threads stay in Lexical JSON; there is no server.',
    suggestionsPanel:
      'Shows SuggestionsPanel for pending proposeDiff markers. No AI provider is connected.',
    uploadImage:
      'Enables file selection, paste and drop. Local embeds a data URL up to 2 MB; hosted uploads to /api/media up to 5 MB and requires signing in.',
    dictation:
      'Starts browser speech recognition only after a separate action. Availability depends on the browser.',
    embeds:
      'Recognizes supported links. YouTube previews load by default; Figma and X load after a click.',
    equations:
      'Offers LaTeX insertion in the insert menu. Saved equation nodes remain registered.',
    readOnly: 'Disables editing and hides the editing controls.',
  },
  editorLocale: 'Editor language and direction',
  imageUploadTarget: 'Image upload storage',
  imageUploadTargetOptions: {
    local: 'Local data URL',
    hosted: 'Hosted media (R2)',
  },
  editorLocaleOptions: {
    inherit: 'Follow site',
    en: 'English',
    'zh-CN': '简体中文',
    ar: 'العربية (right to left)',
  },
  maxLength: 'Character limit',
  maxLengthHint:
    'Highlights excess characters without truncating; clear the field to turn it off.',
  maxLengthPlaceholder: 'No limit',
  placeholder: 'Placeholder',
  placeholderPlaceholder: 'Built-in prompt',
  disabledByReadOnly: 'Turn off read only to change editing controls.',
  disabledBySchema: 'Requires extended document nodes.',
  sourceTitle: 'Source-level customization',
  sourceBody:
    'Toolbar buttons are editable source files. [Open the source registry](/docs/source-registry), copy the files into your project, and pass `toolbar={<FormatToolbar />}` for custom buttons. Config JSON cannot express component source.',
  exportTitle: 'Copy configuration and code',
  npmNotice:
    '`heroui-editor` is not published on npm yet. [Installation status](/docs/installation) explains how to get the source; this snippet uses only the public Editor API and real props.',
  configLabel: 'Config JSON',
  codeLabel: 'JSX / TSX',
  copyShareUrl: 'Copy share URL',
  copyConfig: 'Copy config',
  copyCode: 'Copy JSX',
  configNote: 'Effective configuration currently driving the editor.',
  codeNote: 'Minimal React component generated from the same configuration.',
  shareNote:
    'The URL stores this configuration and restores it on reload or in a new tab.',
  mockSuggest: 'Suggest edits (mock)',
  mockSuggestHint: 'Calls proposeDiff locally. No AI provider is connected.',
  matrixTitle: 'Capability coverage',
  matrixIntro:
    'What this page configures, what the editor always includes, and what stays outside the public props.',
  matrixColumns: {
    capability: 'Capability',
    status: 'Status',
    detail: 'Detail',
  },
  matrixStatus: {
    configurable: 'Configurable',
    always: 'Always on',
    source: 'Source-level',
    unavailable: 'Not implemented',
  },
  matrix: [
    {
      key: 'blocks',
      capability: 'Base blocks',
      status: 'always',
      detail:
        'Headings, paragraphs, lists, checklists, quotes, dividers, links, inline formats, tables, code with Prism, Mermaid diagrams and image URL blocks. No Editor prop turns these off.',
    },
    {
      key: 'code',
      capability: 'Code block wrapping',
      status: 'configurable',
      detail:
        'codeBlockWrap defaults to true and wraps long lines inside code blocks. Set it to false to keep lines on one line with horizontal scrolling.',
    },
    {
      key: 'extended',
      capability: 'Extended blocks and schema',
      status: 'configurable',
      detail:
        'extendedNodes registers pull quotes, columns, cards, collapsible sections, ruby, polls, reviews, equations, embeds, comments and suggestions.',
    },
    {
      key: 'chrome',
      capability: 'Editing controls',
      status: 'configurable',
      detail:
        'toolbar (full, compact or hidden), toolbarPosition (top or bottom), slashMenu, floatingToolbar, blockHandle, tableHoverActions, contextMenu and statusBar. variants changes the table, heading, floating toolbar and slash menu appearance. Find and replace stays available.',
    },
    {
      key: 'writing',
      capability: 'Writing tools',
      status: 'configurable',
      detail:
        'emoji, mentions, completions, dictation, textPatterns, maxLength, placeholder, locale, uploadImage and imageUploadTarget. Dictation depends on browser support.',
    },
    {
      key: 'comments',
      capability: 'Comments',
      status: 'configurable',
      detail:
        'comments adds the selection action; CommentsPanel is rendered by this page as app composition. Threads stay in the document with no backend.',
    },
    {
      key: 'suggestions',
      capability: 'AI suggestions',
      status: 'configurable',
      detail:
        'suggestionsPanel renders SuggestionsPanel for proposeDiff markers. The mock button is local; no provider-backed AI or chat exists yet.',
    },
    {
      key: 'readonly',
      capability: 'Read only, theme and language',
      status: 'configurable',
      detail:
        'readOnly disables editing. The site header controls theme and language and persists both.',
    },
    {
      key: 'tables',
      capability: 'Table hover actions',
      status: 'configurable',
      detail:
        'tableHoverActions adds compact insert row below, delete row, insert column right and delete column controls on editable tables. Deleting a column opens an AlertDialog for confirmation, and the delete-column button is disabled when only one column remains. Table actions in the toolbar stay available, and the hover controls hide in read-only views.',
    },
    {
      key: 'toolbarSource',
      capability: 'Custom toolbar source',
      status: 'source',
      detail:
        'toolbar accepts a ReactElement. Editable button source lives in the source registry and is not generated from config JSON.',
    },
    {
      key: 'backend',
      capability: 'Collaboration, chat and provider AI',
      status: 'unavailable',
      detail:
        'Real-time collaboration, chat sessions and provider-backed AI are outside this build. Pro templates are public previews.',
    },
  ],
};
