/** The product page of the paid editor, loaded with that page only. */
export const pro = {
  pageTitle: 'HeroUI Editor Pro: a Notion-style page editor for React',
  metaDescription:
    'Put a complete Notion-style document page in your HeroUI app: comments, version history, Word and PDF export. {price} once, with full React source.',
  hero: {
    title: 'A Notion-style editor,',
    titleEnd: 'inside your own app',
    body: 'One React component with the cover, comments, history and export already built. You get the source.',
    buy: 'Buy for {price}',
    trial: 'Try it full screen',
    frame: 'HeroUI Editor Pro with a launch plan you can edit',
  },
  tour: {
    label: 'What the page does',
    frame: 'HeroUI Editor Pro playing its features',
    steps: [
      {
        id: 'comments',
        name: 'Comments',
        title: 'Comments sit beside the sentence',
        body: 'Select text, write a note, get a reply. Suggested edits are accepted or rejected in the same column.',
      },
      {
        id: 'versions',
        name: 'History',
        title: 'See what changed, then go back',
        body: 'Added and removed words are marked in the page. Older autosaves are thinned out, versions you name stay, and a restore keeps the text it replaced.',
      },
      {
        id: 'columns',
        name: 'Columns',
        title: 'Drag a block beside another',
        body: 'They become columns, up to five side by side. A column you empty goes away by itself.',
      },
      {
        id: 'theme',
        name: 'Themes',
        title: 'It wears your theme',
        body: 'Colors, corners and fonts come from your HeroUI variables. Change them and the whole page follows.',
      },
      {
        id: 'phone',
        name: 'Phone',
        title: 'The same page on a phone',
        body: 'The page follows its own width. Comments and history move into a sheet from the bottom.',
      },
    ],
  },
  files: {
    title: 'It leaves as a real file',
    body: 'The page writes Word and PDF in the browser, with no server. These are the files it made from the plan above.',
    pdf: 'PDF',
    openPdf: 'Open the PDF',
    openWord: 'Download the Word file',
    word: 'Word',
    picture: 'Page {page} of the exported {format} file',
  },
  install: {
    title: 'Three lines in your app',
    body: 'Run two commands in your app’s folder, add the stylesheet, then import the page and render it. It saves in the browser until you connect your own storage with three methods.',
    needs:
      'Before that, your project needs React 19, HeroUI 3 and Tailwind CSS 4.',
    manual: 'Read the whole manual before you buy',
  },
  compare: {
    title: 'The editor is free. The finished page is Pro.',
    body: 'Nothing in the free editor is locked. Pro is everything around it, finished, with its source.',
    feature: 'Feature',
    free: 'Free editor',
    paid: 'Pro',
    yes: 'Yes',
    no: 'No',
    rows: [
      {
        name: 'Blocks, tables, math, code and outline',
        free: true,
        paid: true,
      },
      { name: 'Follows your HeroUI theme', free: true, paid: true },
      {
        name: 'Comments and suggested edits',
        free: 'Parts to build with',
        paid: 'Finished, beside the text',
      },
      { name: 'Cover, icon and page title', free: false, paid: true },
      {
        name: 'Autosave and offline drafts',
        free: 'Autosave code in the docs',
        paid: 'Built in',
      },
      { name: 'Version history with marked changes', free: false, paid: true },
      {
        name: 'Export',
        free: 'Markdown and HTML',
        paid: 'Word, PDF and Markdown',
      },
      { name: 'License', free: 'MIT', paid: 'Commercial, source included' },
    ],
  },
  price: {
    title: 'Pay once',
    once: 'one time, for one developer',
    items: [
      'The complete page as an npm package and React source',
      'Every version released in the next 12 months',
      'Use in any number of your own and client apps',
      'Full refund within 14 days',
    ],
    free: 'Start with the free editor',
  },
  faq: {
    title: 'Before you buy',
    items: [
      {
        question: 'Do I get the source?',
        answer:
          'Yes. The download has the React and TypeScript source, the built package and an example app. You can change the source and build the package again.',
      },
      {
        question: 'How does a team buy it?',
        answer:
          'Each developer who reads or changes the source needs one license. People who only use your app need none. Every developer buys with their own account.',
      },
      {
        question: 'Can I get a refund?',
        answer:
          'Yes, in full, within 14 days and without a reason. Write to [support@tszones.com](mailto:support@tszones.com). The license ends with the refund. See the [terms](/terms).',
      },
      {
        question: 'How is it different from the editor in HeroUI Pro?',
        answer:
          'HeroUI Pro includes a [Rich Text Editor](https://heroui.pro/docs/react/components/rich-text-editor), a set of composable parts built on Tiptap. HeroUI Editor Pro is a whole document page built on Lexical, with storage, history and file export. It is an independent project, not made by the HeroUI team, and needs no HeroUI Pro license. The [comparison](/docs/compare) lists more editors.',
      },
      {
        question: 'What if you stop updating it?',
        answer:
          'Your copy keeps working. Nothing calls a license server, the versions you received are yours to use for good, and you have the source to change them. The core editor underneath is MIT-licensed.',
      },
      {
        question: 'Does it have live collaboration?',
        answer:
          'No. Two people cannot type in the same page at once. When two windows change a page, the first save wins and the other text is kept as a copy to compare and restore.',
      },
      {
        question: 'Where are documents saved?',
        answer:
          'In the visitor’s browser by default, or on your server through three methods: load, open and commit. No document is sent to us.',
      },
    ],
  },
};
