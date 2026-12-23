export const docGroups = {
  'Getting started': 'Getting started',
  Tutorials: 'Tutorials',
  Recipes: 'Recipes',
  Guides: 'Guides',
  Components: 'Components',
  Reference: 'Reference',
  API: 'API',
  'HeroUI Editor Pro': 'HeroUI Editor Pro',
  Project: 'Project',
};

export const docs = {
  docGroups,
  shell: {
    licenses: 'Licenses & notices',
    documentationMenu: 'Documentation',
    sectionMenu: 'Documentation sections',
    documentation: 'Documentation',
    siteLabel: 'Site',
    browse: 'Browse',
    examples: 'Examples',
    playground: 'Playground',
    pricing: 'Pricing',
    aiTools: 'AI tools',
    templates: 'Templates',
    layouts: 'Layouts',
  },
  mobileBar: {
    openMenu: 'Open documentation menu',
    menu: 'Documentation menu',
    closeMenu: 'Close documentation menu',
  },
  toc: {
    title: 'On this page',
  },
  pager: {
    compactLabel: 'Adjacent pages',
    label: 'Page navigation',
    examplesLabel: 'Example navigation',
    previous: 'Previous page: {title}',
    next: 'Next page: {title}',
    previousExample: 'Previous example: {title}',
    nextExample: 'Next example: {title}',
  },
  pageHeader: {
    copyPage: 'Copy page',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    copiedClipboard: 'Copied to clipboard',
    actionsLabel: '{label} actions for {title}',
    menuLabel: 'Page actions',
    viewMarkdown: 'View as Markdown',
    copyMarkdown: 'Copy Markdown',
    copyPageDescription: 'Puts Markdown on the clipboard',
    viewMarkdownDescription: 'Opens the raw page',
    openInChatGpt: 'Open in ChatGPT',
    openInClaude: 'Open in Claude',
    askAboutPage: 'Asks about this page',
    assistantPrompt:
      'Read the HeroUI Editor documentation page "{title}" at {url} and answer my questions about it.',
  },
  search: {
    trigger: 'Search documentation',
    dialog: 'Search documentation',
    inputLabel: 'Search documentation',
    placeholder: 'Search documentation…',
    clear: 'Clear search',
    close: 'Close search',
    closeButton: 'Close',
    resultsLabel: 'Search results',
    empty: 'No pages found for “{query}”.',
    pageSingular: 'page',
    pagePlural: 'pages',
    escape: 'Esc to close',
    kinds: {
      docs: 'Documentation',
      examples: 'Example',
      templates: 'Template',
      layouts: 'Layout',
      tools: 'Tool',
    },
  },
  examplesUi: {
    viewCode: 'View code',
    viewCodeLabel: 'View code: {label}',
    sourceDialog: '{label} source',
    sourceNote:
      'This file imports `heroui-editor`, published on npm as heroui-editor. [Read the installation guide](/docs/installation) before adding it to your app.',
    readInstallation: 'Read installation',
    editorLabel: '{label} example',
    resetExample: 'Reset example: {label}',
    hideProperties: 'Hide properties',
    showProperties: 'Show properties',
    resetControls: 'Reset controls',
    propertiesLabel: 'Example properties',
  },
  migrateTool: {
    sources: {
      quill: {
        label: 'Quill JSON',
        invalid:
          'This is not a Quill document. Paste the result of quill.getContents().',
      },
      tiptap: {
        label: 'Tiptap JSON',
        invalid:
          'This is not a Tiptap document. Paste the result of editor.getJSON().',
      },
      blocknote: {
        label: 'BlockNote JSON',
        invalid:
          'This is not a BlockNote document. Paste editor.document as JSON.',
      },
      editorjs: {
        label: 'Editor.js JSON',
        invalid:
          'This is not an Editor.js document. Paste the result of editor.save().',
      },
      slate: {
        label: 'Slate or Plate JSON',
        invalid:
          'This is not a Slate or Plate document. Paste editor.children as JSON.',
      },
      draft: {
        label: 'Draft.js JSON',
        invalid:
          'This is not a Draft.js document. Paste the result of convertToRaw().',
      },
    },
    openFile: 'Open file',
    result: 'Result',
    copyResult: 'Copy JSON',
    notes: 'Not carried over',
    copyNotes: 'Copy list',
    allKept: 'Everything was carried over.',
    removed: '{feature}: removed',
    changed: '{feature}: changed',
    times: '{count} times',
    invalidJson: 'This is not valid JSON.',
    features: {
      'block-format': 'Block format',
      color: 'Color',
      embed: 'Custom embed',
      font: 'Font',
      'font-size': 'Font size',
      frame: 'Callout, columns or section',
      image: 'Image',
      link: 'Link',
      'media-layout': 'Image or video layout',
      'table-layout': 'Table layout',
      'text-format': 'Text format',
      video: 'Video',
    },
    reasons: {
      'block-format changed':
        'This block cannot be inside a list item or a quote. It now follows it.',
      'block-format removed':
        'The editor has no matching block format. The text was kept.',
      'color changed':
        'The color is now one from the theme, or moved from the block to its text.',
      'color removed': 'This is not a color the editor can use.',
      'embed changed': 'This custom embed is now plain text or a link.',
      'embed removed': 'The editor has no block for this embed.',
      'font removed': 'This is not a font name the editor can use.',
      'font-size removed': 'This is not a font size the editor can use.',
      'frame changed':
        'The callout, columns or section was kept. Its own icon, label or widths were not.',
      'image removed':
        'The address is not http(s), an absolute path or an embedded PNG, GIF, JPEG, WebP or AVIF file.',
      'link changed': 'The address had no https://, so it was added.',
      'link removed':
        'The address is not allowed in a link. The text was kept.',
      'media-layout removed':
        'The image or video was kept. Its size, position or link was not.',
      'table-layout changed':
        'A cell was wider or taller than its table. It now ends at the edge.',
      'table-layout removed':
        'The table was kept. This part of its layout was not.',
      'text-format removed':
        'The editor has no matching text format. The text was kept.',
      'video changed':
        'This video is now a link, or lost its start time or playlist.',
      'video removed': 'The address of this video is not allowed.',
    },
  },
  documentExample: {
    sample: {
      before: 'A comment box, a caption field, a quick note: ',
      bold: 'the same editor',
      after: ' without the toolbar chrome.',
    },
    formatLabel: 'Document output format',
    preparing: 'Preparing document output…',
  },
  frameworks: {
    label: 'Framework',
  },
  pmTabs: {
    label: 'Package manager',
  },
  registryDemo: {
    filesLabel: 'Basic editor files',
    install: 'Install',
    editor: 'Editor',
    toolbar: 'Toolbar',
    basicEditorAria: 'Try the basic editor',
    moreToggle: 'Install a toolbar or block separately',
    seedTitle: 'Reading group',
    seedBody: 'Bring a favorite passage to share on Thursday.',
  },
};
