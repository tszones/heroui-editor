import { faq } from './pro-faq.ts';

/** The product page of the paid editor, loaded with that page only. */
export const pro = {
  pageTitle: 'HeroUI Editor Pro: a Notion-style page editor for React',
  metaDescription:
    'Put a complete Notion-style document page in your HeroUI app: comments, version history, Word and PDF export. {price} once, with full React source.',
  hero: {
    title: 'A Notion-style editor,',
    titleEnd: 'inside your own app',
    body: 'A ready-made document page for your React app, with cover, comments, version history, and Word and PDF export. You get the source. It is not part of HeroUI Pro.',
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
        body: 'Added and removed words are marked in the page. A version you name stays, and a restore keeps the text it replaced.',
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
        title: 'It uses your theme',
        body: 'Colors, corners and fonts come from your HeroUI variables. Change them and the whole page follows.',
      },
      {
        id: 'phone',
        name: 'Phone',
        title: 'The same page on a phone',
        body: 'On a narrow screen, comments and history open from the bottom.',
      },
    ],
  },
  files: {
    title: 'Export to Word and PDF',
    body: 'The page writes Word and PDF in the browser, with no server. These are the files it made from the launch plan in the demo above.',
    pdf: 'PDF',
    openPdf: 'Open the PDF',
    openWord: 'Download the Word file',
    word: 'Word',
    picture: 'Page {page} of the exported {format} file',
  },
  install: {
    title: 'After you pay',
    steps: [
      {
        id: 'download',
        title: 'You get the source',
        body: 'Your purchases page opens with two commands and an archive to download. You can change the source and build the package again.',
      },
      {
        id: 'add',
        title: 'Add it to your project',
        body: 'It needs React 19, Tailwind CSS 4 and HeroUI 3.0.2 or a newer 3.x. HeroUI is added if it is missing.',
      },
      {
        id: 'show',
        title: 'Show the page',
        body: 'Import the styles and the component. Pages are saved in the browser until you do the next step.',
      },
      {
        id: 'server',
        title: 'Keep pages in your database',
        body: 'You add three files: the page, an API route and the database code. The manual has all three for Next.js, with Postgres or SQLite, and shows where your login check goes.',
      },
    ],
    files: [
      ['src/', 'React and TypeScript source'],
      ['heroui-editor-page-{version}.tgz', 'the built package'],
      ['demo/', 'example app with sample pages and five themes'],
      ['tests/', 'unit and browser tests'],
      ['README.md', 'the manual, in English and Chinese'],
    ],
    manual: 'Read the whole manual before you buy',
  },
  compare: {
    title: 'What Pro adds to the free editor',
    body: 'Pro is built on the free editor, which stays MIT-licensed and also works on its own.',
    feature: 'Feature',
    free: 'Free editor',
    paid: 'Pro',
    yes: 'Yes',
    no: 'No',
    rows: [
      {
        id: 'blocks',
        name: 'Blocks, columns, tables, math, code and outline',
        free: true,
        paid: true,
      },
      {
        id: 'theme',
        name: 'Follows your HeroUI theme',
        free: true,
        paid: true,
      },
      {
        id: 'comments',
        name: 'Comments and suggested edits',
        free: 'Panels you place yourself',
        paid: 'Built in, beside the text',
      },
      {
        id: 'head',
        name: 'Cover, icon and page title',
        free: false,
        paid: true,
      },
      {
        id: 'drafts',
        name: 'Autosave and offline drafts',
        free: 'Autosave code in the docs',
        paid: 'Built in',
      },
      {
        id: 'server',
        name: 'Saving on your server',
        free: 'Example code in the docs',
        paid: 'API handler included; database code to copy from the manual',
      },
      {
        id: 'history',
        name: 'Version history with marked changes',
        free: false,
        paid: true,
      },
      {
        id: 'share',
        name: 'Read-only link',
        free: 'Component that shows a page read-only',
        paid: 'Share button too; anyone with the link can read, but not the comments',
      },
      {
        id: 'export',
        name: 'Export',
        free: 'Markdown and HTML',
        paid: 'Word, PDF and Markdown',
      },
      { id: 'together', name: 'Live collaboration', free: false, paid: false },
      {
        id: 'wiki',
        name: 'Page tree and search across pages',
        free: false,
        paid: false,
      },
      {
        id: 'license',
        name: 'License',
        free: 'MIT',
        paid: 'Commercial, source included',
      },
    ],
  },
  price: {
    title: 'Pay once',
    once: 'for each developer',
    items: [
      'The React source and the built npm package',
      'Every version of the next 12 months, yours to keep. It does not renew by itself',
      'Any number of apps, your own or your clients’, with any number of users',
      'Full refund within 14 days, without a reason',
    ],
    free: 'Start with the free editor',
  },
  faq,
};
