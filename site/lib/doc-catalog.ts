import { apiReferencePages } from './doc-catalog-api.ts';
import { migrationPages } from './doc-catalog-migrations.ts';
import { proPages } from './doc-catalog-pro.ts';
import { projectPages } from './doc-catalog-project.ts';
import { recipePages } from './doc-catalog-recipes.ts';
import { tutorialPages } from './doc-catalog-tutorials.ts';
import type { DocGroup } from './doc-groups.ts';
import { offerOnSale } from './offer.ts';

export { type DocGroup, docGroups } from './doc-groups.ts';

/** Shared by the browser, the Markdown build and the offline CLI. */
export const docCatalog = [
  {
    slug: 'introduction',
    group: 'Getting started',
    title: 'Introduction',
    description: 'A block editor built with Lexical, React Aria, and HeroUI.',
  },
  {
    slug: 'installation',
    group: 'Getting started',
    title: 'Installation',
    description:
      'Install the core package in a React app and load the editor styles.',
  },
  {
    slug: 'quick-start',
    group: 'Getting started',
    title: 'Quick start',
    description:
      'Render an editor, add initial content, and listen for changes.',
  },
  {
    slug: 'nextjs-rich-text-editor',
    group: 'Getting started',
    title: 'Next.js rich text editor',
    description:
      'Use HeroUI Editor in the Next.js App Router: a client wrapper, HeroUI styles, next/dynamic, server-rendered documents and saving to a route handler.',
  },
  {
    slug: 'vite-rich-text-editor',
    group: 'Getting started',
    title: 'Vite rich text editor',
    description:
      'Use HeroUI Editor in a Vite + React app: Tailwind CSS v4 plugin, CSS import order, onChange JSON, Markdown export and theme setup.',
  },
  {
    slug: 'remix-rich-text-editor',
    group: 'Getting started',
    title: 'Remix and React Router rich text editor',
    description:
      'Add a Remix rich text editor, or put the same editor in a React Router route: styles, saving through an action, Markdown and HTML export, and SSR fixes.',
  },
  {
    slug: 'astro-rich-text-editor',
    group: 'Getting started',
    title: 'Astro rich text editor',
    description:
      'Use HeroUI Editor in an Astro site: React islands with client:load or client:only, Tailwind CSS v4, saving JSON, Markdown and HTML export, and the head and styles fixes.',
  },
  {
    slug: 'sveltekit-rich-text-editor',
    group: 'Getting started',
    title: 'SvelteKit rich text editor',
    description:
      'Use HeroUI Editor in a SvelteKit site: mount the React editor from onMount, load HeroUI and Tailwind CSS v4 styles in order, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  {
    slug: 'nuxt-rich-text-editor',
    group: 'Getting started',
    title: 'Nuxt rich text editor',
    description:
      'Use HeroUI Editor in a Nuxt app: mount the React editor from a Vue component, load HeroUI and Tailwind CSS v4 styles in order, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  {
    slug: 'vue-rich-text-editor',
    group: 'Getting started',
    title: 'Vue rich text editor',
    description:
      'Use HeroUI Editor in a Vue 3 + Vite app: mount the React editor in onMounted with createRoot, set React JSX in tsconfig, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  {
    slug: 'angular-rich-text-editor',
    group: 'Getting started',
    title: 'Angular rich text editor',
    description:
      'Use HeroUI Editor in an Angular app: mount the React editor in ngAfterViewInit with createRoot, enable JSX in tsconfig, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  {
    slug: 'vanilla-js-rich-text-editor',
    group: 'Getting started',
    title: 'Vanilla JS rich text editor',
    description:
      'Use HeroUI Editor in a plain Vite page without a framework: mount the React editor in TypeScript with createRoot, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and unmount it cleanly.',
  },
  {
    slug: 'electron-rich-text-editor',
    group: 'Getting started',
    title: 'Electron rich text editor',
    description:
      'Use HeroUI Editor in an Electron app: load the Vite build with loadFile, expose file open and save over preload IPC, set a CSP without unsafe-eval, and bundle styles and chunks.',
  },
  {
    slug: 'react-rich-text-editor',
    group: 'Getting started',
    title: 'React rich text editor',
    description:
      'Add HeroUI Editor to a plain React app: install it, render the smallest component, and handle blog, comment and admin form drafts with JSON or Markdown.',
  },
  {
    slug: 'tailwind-rich-text-editor',
    group: 'Getting started',
    title: 'Tailwind CSS rich text editor',
    description:
      'Use HeroUI Editor with Tailwind CSS v4: install, import order, @source content scanning, HeroUI and Pro themes, dark mode, style overrides and fixes.',
  },
  {
    slug: 'source-registry',
    group: 'Getting started',
    title: 'Source registry',
    description:
      'Copy a working editor and toolbar into your project. Keep your changes when you update the core.',
  },
  {
    slug: 'ai-tools',
    group: 'Getting started',
    title: 'AI tools',
    description:
      'Give your coding assistant the editor documentation, a skill and working examples.',
  },
  {
    slug: 'compare',
    group: 'Getting started',
    title: 'Compare editors',
    description:
      'How heroui-editor compares with nine other editors on features, price and size, and when to pick another one.',
  },
  {
    slug: 'heroui-editor-vs-heroui-lexical-editor',
    group: 'Getting started',
    title: 'heroui-editor vs heroui-lexical-editor',
    description:
      'heroui-editor (npm: heroui-editor) and dan6erbond/heroui-lexical-editor are different projects. Compare engine, install, license, comments and Word paste.',
  },
  {
    slug: 'heroui-rich-text-editor',
    group: 'Getting started',
    title: 'Rich text editor for HeroUI',
    description:
      'Four ways to add a rich text editor to a HeroUI app, with prices, download sizes and code for a Tiptap toolbar.',
  },
  {
    slug: 'how-we-test',
    group: 'Getting started',
    title: 'How we test',
    description:
      'What we tested in browsers, frameworks, large documents and Pro, what failed, what is not tested yet, and how to run it yourself.',
  },
  {
    slug: 'faq',
    group: 'Getting started',
    title: 'Frequently asked questions',
    description:
      'Short answers about pricing, requirements, saving, uploads, blocks, languages, themes, migration and testing, with links to the detailed guides.',
  },
  ...tutorialPages,
  ...recipePages,
  {
    slug: 'react-patterns',
    group: 'Guides',
    title: 'Common React setups',
    description:
      'Connect the editor to state, TanStack Query, Redux, forms and dialogs without losing a word or the caret.',
  },
  {
    slug: 'blocks',
    group: 'Guides',
    title: 'Blocks and formatting',
    description:
      'Headings, lists, quotes, code, tables, images, dividers, links and inline formats.',
  },
  {
    slug: 'build-a-notion-like-editor',
    group: 'Guides',
    title: 'Build a Notion-like block editor',
    description:
      'Build a Notion-like block editor with heroui-editor: slash menu, drag handles, tables, JSON and Markdown saving, comments, custom blocks, and its limits.',
  },
  {
    slug: 'content-state',
    group: 'Guides',
    title: 'Content and state',
    description:
      'Set the first content, save the document as JSON, and open it again.',
  },
  {
    slug: 'reader',
    group: 'Guides',
    title: 'Show saved documents',
    description:
      'Render saved documents without the editor, on a server or in the browser.',
  },
  {
    slug: 'open-word-files',
    group: 'Guides',
    title: 'Open Word files',
    description:
      'Turn a .docx file into a document you can edit, in the browser or on a server, with a list of what was left out.',
  },
  ...migrationPages,
  {
    slug: 'uploads',
    group: 'Guides',
    title: 'Uploads',
    description:
      'Send images to your own server, S3-compatible storage or a third-party service.',
  },
  {
    slug: 'markdown',
    group: 'Guides',
    title: 'Markdown',
    description: 'Type and paste Markdown, import it and export it.',
  },
  {
    slug: 'theming',
    group: 'Guides',
    title: 'Theming',
    description:
      'Use your HeroUI colors, fonts and dark mode, or paste a theme.',
  },
  {
    slug: 'localization',
    group: 'Guides',
    title: 'Localization',
    description:
      'Switch the editor interface to Chinese or nine other shipped languages, override a few labels, and set the language and direction of saved documents.',
  },
  {
    slug: 'your-own-block',
    group: 'Guides',
    title: 'Your own block',
    description:
      'Add a block in one file: menus, editing, export and the read-only view.',
  },
  {
    slug: 'your-own-commands',
    group: 'Guides',
    title: 'Your own commands',
    description:
      'Add menu items, toolbar buttons, shortcuts and trigger characters.',
  },
  {
    slug: 'status-and-dates',
    group: 'Guides',
    title: 'Status, dates and ratings',
    description:
      'Put a status, a date, progress or a rating in a sentence, with names of your own.',
  },
  {
    slug: 'long-articles',
    group: 'Guides',
    title: 'Long articles',
    description:
      'A table of contents that writes itself, and links to a section of the page.',
  },
  {
    slug: 'extensions',
    group: 'Guides',
    title: 'Extensions',
    description:
      'What an extension is, how to add a block, and how to build your own editor.',
  },
  {
    slug: 'editor',
    group: 'Components',
    title: 'Editor',
    description: 'Every Editor prop and callback, and what each one does.',
  },
  {
    slug: 'toolbar',
    group: 'Components',
    title: 'Toolbar',
    description: 'Which buttons the toolbar has, and how to use your own.',
  },
  {
    slug: 'slash-menu',
    group: 'Components',
    title: 'Slash menu',
    description:
      'Insert a block by typing / on an empty line or after a space.',
  },
  {
    slug: 'floating-toolbar',
    group: 'Components',
    title: 'Selection toolbar',
    description:
      'Format selected text and apply links from the selection toolbar.',
  },
  {
    slug: 'status-bar',
    group: 'Components',
    title: 'Status bar',
    description:
      'Show word and character counts below the editor, or set a limit.',
  },
  {
    slug: 'ai-diff',
    group: 'Components',
    title: 'AI suggestions',
    description:
      'Turn AI edits into suggestions, and accept or reject them one by one.',
  },
  {
    slug: 'comments',
    group: 'Components',
    title: 'Comments',
    description:
      'Comment on selected text, then reply and resolve in a side panel.',
  },
  {
    slug: 'commands',
    group: 'Reference',
    title: 'Commands and helpers',
    description:
      'Format blocks and text, insert tables, images and dividers, and manage links.',
  },
  {
    slug: 'keyboard-shortcuts',
    group: 'Reference',
    title: 'Keyboard shortcuts',
    description: 'Keys for formats and menus, and Markdown you can type.',
  },
  {
    slug: 'accessibility',
    group: 'Reference',
    title: 'Accessibility',
    description:
      'Keyboard operation, screen reader names and announcements, contrast, motion and language direction, with the limits.',
  },
  ...apiReferencePages,
  // Before the sale nobody finds them: not here, in search or in files for AI.
  ...(offerOnSale ? proPages : []),
  ...projectPages,
] as const satisfies readonly {
  slug: string;
  title: string;
  description: string;
  group: DocGroup;
}[];
