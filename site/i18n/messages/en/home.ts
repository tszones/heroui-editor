export const home = {
  seo: {
    title: 'HeroUI Editor — React block editor for HeroUI',
    description:
      'A React block editor for HeroUI v3 and Lexical. Read the quick start, try live examples, and edit the toolbar source in your project.',
  },
  hero: {
    titleLine1: 'Rich text.',
    titleLine2: 'Made for HeroUI.',
    body: 'A React block editor built on Lexical. Write with familiar shortcuts, shape your document, and make the controls your own.',
    primaryCta: 'Read the quick start',
    secondaryCta: 'Browse examples',
    installNote: 'Published on npm as heroui-editor.',
    demoLoading: 'Loading editor demo',
  },
  foundations: {
    title: 'Built on familiar foundations.',
  },
  features: {
    title: 'Blocks, shortcuts and source you can edit.',
    body: 'Structure a document, stay on the keyboard, and carry your content into your application.',
    preview: {
      task: 'Task',
      owner: 'Owner',
      mobileLayout: 'Mobile layout',
      leo: 'Leo',
      checkShortcuts: 'Check the shortcuts',
      checkmark: '✓',
    },
    items: [
      {
        key: 'blocks',
        title: 'A document made of blocks',
        body: 'Headings, lists, checklists, quotes, code, and dividers. A home for more than plain text.',
      },
      {
        key: 'keyboard',
        title: 'Stay on the keyboard',
        body: 'Markdown shortcuts, slash commands, and familiar formatting keys keep ideas moving.',
      },
      {
        key: 'controls',
        title: 'Controls where you need them',
        body: 'A formatting toolbar, a selection toolbar, and a block gutter. Use the parts that fit.',
      },
      {
        key: 'theme',
        title: 'Your theme, all the way through',
        body: 'HeroUI components and tokens, from the first paragraph to the last menu. Light and dark included.',
      },
      {
        key: 'portable',
        title: 'Keep your content portable',
        body: 'Save Lexical JSON or move documents through Markdown and HTML import and export.',
      },
      {
        key: 'extend',
        title: 'Room for your own ideas',
        body: 'Start with the Editor component, then compose your own controls with Lexical extensions.',
      },
    ],
  },
  quickStart: {
    title: 'Install it, then make it yours.',
    body: 'heroui-editor is on npm. Try a live document, install the package, and edit the toolbar in your project.',
    guideLink: 'Read the quick start',
    steps: [
      {
        title: '1. Try a real document',
        body: 'Open a template or a live example and test formatting, Markdown, tables and export in your browser.',
      },
      {
        title: '2. Install the package',
        body: 'Add heroui-editor with bun, npm, pnpm, or yarn. The installation guide covers styles and the first Editor.',
      },
      {
        title: '3. Edit the toolbar',
        body: 'Read the layout and toolbar files in the source registry. Package updates leave those files in your repo.',
      },
    ],
  },
  integration: {
    title: 'Your toolbar lives in your repo.',
    body: 'Edit the buttons in `format-toolbar.tsx`. The core handles selection, undo and document storage formats. Upgrading the package leaves your files in place.',
    linkLabel: 'View the two source files',
    fileName: 'note.tsx',
    note: 'React 19, Tailwind CSS v4, and the open source HeroUI v3 components.',
  },
  pricingBoundary: {
    title: 'Open source core, optional Blocks Pro.',
    body: 'The core editor is free to use under MIT. Blocks Pro adds the complete workflow source, guides and tests for $29 once per developer.',
    coreName: 'Editor core',
    free: 'Free',
    coreBody:
      'Use the editor, conversions and editable toolbar in commercial apps under MIT. Install heroui-editor from npm.',
    proName: 'Blocks Pro',
    proPrice: '$29',
    proPriceNote: 'one-time payment per developer',
    proBody:
      'Source code, integration guides and tests for both workflows, with 12 months of updates. After purchase, install and update with the heroui-editor-pro CLI.',
    linkLabel: 'See pricing and availability',
  },
  faq: {
    title: 'Before you build with it',
    body: 'Licensing, installation, stack and Blocks Pro.',
    items: [
      {
        question: 'Is HeroUI Editor open source?',
        answer:
          'The editor is MIT-licensed and published on npm as heroui-editor. Editable toolbar, layout and free template source are in the source registry. The documentation presentation includes Apache-2.0 HeroUI adaptations noted in [the notices](/licenses/NOTICE.txt).',
      },
      {
        question: 'How do I install the editor?',
        answer:
          'Install heroui-editor with `bun add heroui-editor`, `npm install heroui-editor`, `pnpm add heroui-editor`, or `yarn add heroui-editor`. Styles and the first Editor are in the [installation guide](/docs/installation). Toolbar and layout files are in the [source registry](/docs/source-registry). Saving a document is in the [quick start](/docs/quick-start).',
      },
      {
        question: 'What stack do I need?',
        answer:
          'React 19, Tailwind CSS v4 and HeroUI v3 (`@heroui/react` and `@heroui/styles`). The editor uses Lexical 0.54. Strict TypeScript projects may need ES2023.Intl and ESNext.Disposable in their lib list; see [installation](/docs/installation).',
      },
      {
        question: 'How is this different from Tiptap, BlockNote or Lexical?',
        answer:
          'It is built directly on Lexical with HeroUI v3 controls and React Aria interactions. Lexical is the document engine here, not a separate product layer; Tiptap and BlockNote each bring their own extension and UI layers. If your app already uses Lexical and HeroUI, you keep both and edit the toolbar source in your repo. See the [roadmap](/docs/roadmap) for what works today.',
      },
      {
        question: 'Can I use it commercially, and what does Blocks Pro add?',
        answer:
          'The MIT core can be used in commercial apps. Blocks Pro is a one-time $29 license per developer for additional workflow source, integration guides and tests, with 12 months of updates. See [pricing](/pricing).',
      },
      {
        question: 'How do I contact support?',
        answer:
          'Email [support@tszones.com](mailto:support@tszones.com) for purchase, license or integration questions.',
      },
    ],
  },
  agent: {
    title: 'Working with a coding assistant?',
    body: 'Share the docs index, install the agent skill, or print offline guides and examples with the CLI.',
    aiToolsGuide: 'AI tools guide',
    agentSkill: 'Agent skill',
  },
  closing: {
    title: 'Make room for your next idea.',
    body: 'Try the editor in a real document, then explore how it fits your React app.',
    primaryCta: 'Read the quick start',
    secondaryCta: 'Browse examples',
  },
  demo: {
    title: 'A document you can make your own',
    reset: 'Reset document',
    editorLabel: 'Interactive editor demo',
    legend: 'Demo preset',
    presets: {
      checklist: 'Release checklist',
      code: 'Code & diagram',
    },
    hints: {
      checklist:
        'Edit a table cell, toggle a checkbox, or type @Mina and /date.',
      code: 'Edit the highlighted code, change the Mermaid fence, or type / for more blocks.',
    },
    placeholder: 'Write something. Type / to insert a block.',
    playground: 'Open full playground',
    templates: 'Templates',
  },
};
