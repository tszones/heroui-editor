export const home = {
  seo: {
    title: 'heroui-editor: HeroUI v3 rich text editor for React',
    description:
      'heroui-editor is a free, MIT-licensed rich text editor for React and HeroUI v3. HeroUI Editor Pro is an optional one-time $29 page editor.',
  },
  hero: {
    titleLine1: 'Rich text.',
    titleLine2: 'Made for HeroUI.',
    body: 'heroui-editor is a free, MIT-licensed block editor for React that takes on your HeroUI theme.',
    primaryCta: 'Read the install guide',
    editorLabel: 'Editable headline',
  },
  stage: {
    pause: 'Pause animation',
    play: 'Play animation',
    copyInstall: 'Copy install command',
  },
  poster: {
    label: 'One document. Your theme.',
    themeOptions: 'Preview theme',
    filmTitle: 'The editor, in motion.',
    closeVideo: 'Close video',
    filmDescription: 'From first draft to tables, code and diagrams.',
    play: 'Watch the 20-second demo',
    pause: 'Pause the walkthrough',
    replay: 'Watch again',
    seek: 'Seek in the walkthrough',
    fullscreen: 'Toggle fullscreen',
    filmError: 'The video could not play.',
    openVideo: 'Open the video',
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
  faq: {
    title: 'Before you build with it',
    body: 'Licensing, installation and stack.',
    items: [
      {
        question: 'Is heroui-editor open source?',
        answer:
          'Yes. The editor is MIT-licensed and published on npm as heroui-editor. Editable toolbar, layout and free template source are in the source registry. HeroUI Editor Pro is a separate, optional one-time purchase; the core package stays MIT-licensed and free. The documentation presentation includes Apache-2.0 HeroUI adaptations noted in [the notices](/licenses/NOTICE.txt).',
      },
      {
        question: 'How do I install the editor?',
        answer:
          'Run `npm install heroui-editor @heroui/react @heroui/styles`. The [installation guide](/docs/installation) has the files to copy for Next.js, Vite, React Router, TanStack Start and Astro. Toolbar and layout files are in the [source registry](/docs/source-registry). Saving a document is in the [quick start](/docs/quick-start).',
      },
      {
        question: 'What stack do I need?',
        answer:
          'React 19, Tailwind CSS v4 and HeroUI v3 (`@heroui/react` and `@heroui/styles`). The editor uses Lexical 0.54.',
      },
      {
        question:
          'How is this different from Tiptap, BlockNote or the HeroUI Pro editor?',
        answer:
          'It is built directly on Lexical with HeroUI v3 controls and React Aria interactions. Lexical is the document engine here, not a separate product layer; Tiptap and BlockNote each bring their own extension and UI layers. HeroUI Pro has its own [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor), a composable component built on Tiptap that stores Tiptap JSON and needs a HeroUI Pro license. HeroUI Editor is MIT-licensed, stores Lexical JSON, uses the open source HeroUI components and keeps the toolbar source in your repo. See the [comparison](/docs/compare) for features, prices, sizes and when to pick another editor.',
      },
      {
        question: 'Can I use it in a commercial app?',
        answer:
          'Yes. The core heroui-editor package, toolbar source and templates are MIT-licensed, with no limit on users or documents. HeroUI Editor Pro is optional and costs $29 once. See [what is included](/pricing).',
      },
      {
        question: 'How do I contact support?',
        answer:
          'Email [support@tszones.com](mailto:support@tszones.com) for license or integration questions.',
      },
    ],
  },
  closing: {
    title: 'Start with one command.',
    installation: 'Install guide',
    alternatives: 'Editor alternatives',
    compare: 'Compare editors',
    howWeTest: 'How we test',
    playground: 'Playground',
    agentSkill: 'Agent skill',
  },
};
