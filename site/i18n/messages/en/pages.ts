import { account } from './account.ts';
import { playground } from './playground.ts';

export const pages = {
  examples: {
    title: 'Examples',
    description:
      'Try a feature in a live editor, then open View code to copy its React component.',
    metaDescription:
      'Try live HeroUI Editor examples and copy their React source: tables, code blocks, Mermaid diagrams, embeds and more.',
    searchLabel: 'Search examples',
    searchPlaceholder: 'Search examples…',
    searchClear: 'Clear example search',
    emptyMatch: 'No examples match “{query}”.',
    clearSearch: 'Clear search',
    showing: 'Showing {shown} of {total} examples{matching}.',
    matching: ' matching “{query}”',
    docsLink: 'Read the documentation',
    openPlayground: 'Open in Playground',
    blocksGuideLink: 'Blocks and formatting guide',
    categories: {
      All: 'All',
      Writing: 'Writing',
      Formatting: 'Formatting',
      Blocks: 'Blocks',
      Document: 'Document',
    },
  },
  templates: {
    title: 'Layouts',
    metaTitle: 'React editor layouts | HeroUI Editor',
    metaDescription:
      'Two ways to place an editor in a page, with React source.',
    pageTitle: '{title}: React layout | HeroUI Editor',
    withCorePackage:
      'With the [core package](/docs/installation) installed, add this file from the [source registry](/docs/source-registry).',
    retired:
      'Blocks Pro is no longer sold. If you bought it, download it from [Purchases](/purchases).',
  },
  pricing: {
    /** Shown while the page editor is on sale. */
    pro: {
      metaDescription:
        'HeroUI Editor Pro is a Notion-style document page for React, with databases, comments, version history, and Word and PDF export. One payment, full source.',
      body: 'A Notion-style document page for your HeroUI app, delivered as React source.',
      once: 'once, per developer',
      buy: 'Buy',
      trial: 'Try it online',
      picture: 'A launch plan open in HeroUI Editor Pro',
      freeTitle: 'The core editor is free and open source',
      tierNote:
        'The core heroui-editor package is free, MIT-licensed and published on npm (npm install heroui-editor). HeroUI Editor Pro is a separate, optional one-time {price} purchase.',
      included: [
        'Cover, icon, title and outline',
        'Databases as a board, table or calendar',
        'Comments and suggested edits',
        'Autosave, drafts and version history',
        'Word, PDF and Markdown export, Notion import',
        'Phone, dark mode and ten languages',
        'React source, 12 months of updates',
        'Full refund within 14 days',
      ],
      compare: 'Compare Pro with the free editor',
    },
    pageTitle: 'Pricing | HeroUI Editor',
    metaDescription:
      'HeroUI Editor is free and MIT-licensed: the React editor, its toolbar source, templates and examples, for personal and commercial apps.',
    title: 'Free and open source',
    body: 'MIT-licensed. Use it in personal and commercial apps, with no limit on users or documents.',
    cta: 'Read the quick start',
    includedTitle: 'What you get',
    included: [
      {
        title: 'The editor',
        body: 'Headings, lists, tables, code, images, diagrams, comments and suggested edits.',
        href: '/docs/blocks',
      },
      {
        title: 'Toolbar source',
        body: 'A file in your project. Add, remove and reorder the buttons.',
        href: '/docs/source-registry',
      },
      {
        title: 'Your HeroUI theme',
        body: 'Colors, radius and fonts come from your app, in light and dark.',
        href: '/docs/theming',
      },
      {
        title: 'Documents you own',
        body: 'Save JSON in your own database. Import and export Markdown and HTML.',
        href: '/docs/content-state',
      },
      {
        title: 'Live examples',
        body: 'Try each feature, then copy its React source.',
        href: '/examples',
      },
    ],
    support: 'License or integration question? Email {email}.',
  },
  account,
  playground,
};
