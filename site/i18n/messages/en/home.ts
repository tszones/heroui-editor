export const home = {
  seo: {
    title: 'HeroUI Editor — React block editor for HeroUI',
    description:
      'A React block editor for HeroUI v3 and Lexical. Read the quick start, try live examples, and edit the toolbar source in your project.',
  },
  hero: {
    titleLine1: 'Rich text.',
    titleLine2: 'Made for HeroUI.',
    body: 'An open source block editor for React that takes on your HeroUI theme.',
    primaryCta: 'Read the quick start',
    editorLabel: 'Editable headline',
  },
  stage: {
    pause: 'Pause animation',
    play: 'Play animation',
    copyInstall: 'Copy install command',
  },
  poster: {
    label: 'One document in five HeroUI themes',
    useTheme: 'Use the {theme} theme',
    title: 'The spring release is ready to ship.',
    lead: [
      'Mina wrote the changelog. Leo is testing the ',
      'mobile layout',
      ' on a real phone, and ',
      'the final copy',
      ' lands on Friday.',
    ],
    columns: ['Task', 'Owner', 'Status', 'Due', 'Notes'],
    rows: [
      ['Changelog', 'Mina', 'Done', 'Monday', 'Linked from the docs'],
      ['Mobile layout', 'Leo', 'In progress', 'Wednesday', 'Check the table'],
      ['Final copy', 'Mina', 'In review', 'Friday', 'Two edits left'],
    ],
    checks: ['Check the shortcuts', 'Record the demo', 'Add a screenshot'],
    quote: 'Ship the small thing, then write down what changed.',
  },
  writing: {
    titleBefore: 'Type',
    titleAfter: 'and keep going.',
    reset: 'Start over',
    slash: {
      label: 'Slash menu',
      heading: 'Launch week',
      line: 'Here is who owns what.',
      table: [
        ['Task', 'Owner', 'Status'],
        ['Changelog', 'Mina', 'Done'],
        ['Mobile layout', 'Leo', 'In progress'],
      ],
    },
    edits: {
      label: 'Suggested edits',
      // [before→after] marks one suggested change.
      lines: [
        'The [draft→final copy] is ready[ for review→].',
        'Publish on [Friday→Monday].',
      ],
    },
    diagram: {
      label: 'Mermaid diagrams',
      nodes: ['Draft', 'Review', 'Publish'],
      typed: 'Legal',
    },
  },
  source: {
    titleLine1: 'Your toolbar',
    titleLine2: 'lives in your repo.',
    linkLabel: 'View the source files',
    fileName: 'format-toolbar.tsx',
    sample: 'Every line is a button.',
    toggle: 'Toggle {name}',
    moveUp: 'Move {name} up',
    moveDown: 'Move {name} down',
  },
  pro: {
    title: 'Blocks Pro',
    titleAfter: 'Finished editors, in source.',
    priceNote: 'one-time, per developer',
    preview: 'Try a preview',
    details: 'What is included',
    flip: 'Flip the card',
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
        question:
          'How is this different from Tiptap, BlockNote or the HeroUI Pro editor?',
        answer:
          'It is built directly on Lexical with HeroUI v3 controls and React Aria interactions. Lexical is the document engine here, not a separate product layer; Tiptap and BlockNote each bring their own extension and UI layers. HeroUI Pro has its own [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor), a composable component built on Tiptap that stores Tiptap JSON and needs a HeroUI Pro license. HeroUI Editor is MIT-licensed, stores Lexical JSON, uses the open source HeroUI components and keeps the toolbar source in your repo. See the [comparison](/docs/compare) for features, prices, sizes and when to pick another editor.',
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
  closing: {
    title: 'Start with one command.',
    quickStart: 'Quick start',
    playground: 'Playground',
    agentSkill: 'Agent skill',
  },
};
