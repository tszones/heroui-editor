import { apiMeta } from './catalog-api.ts';
import { proMeta } from './catalog-pro.ts';
import { recipeMeta } from './catalog-recipes.ts';
import { tutorialMeta } from './catalog-tutorials.ts';

export const docMeta = {
  introduction: {
    title: 'Introduction',
    description: 'A block editor built with Lexical, React Aria, and HeroUI.',
  },
  compare: {
    title: 'Compare editors',
    description:
      'How heroui-editor compares with nine other editors on features, price and size, and when to pick another one.',
  },
  'heroui-editor-vs-heroui-lexical-editor': {
    title: 'heroui-editor vs heroui-lexical-editor',
    description:
      'heroui-editor (npm: heroui-editor) and dan6erbond/heroui-lexical-editor are different projects. Compare engine, install, license, comments and Word paste.',
  },
  'heroui-rich-text-editor': {
    title: 'Rich text editor for HeroUI',
    description:
      'Four ways to add a rich text editor to a HeroUI app, with prices, download sizes and code for a Tiptap toolbar.',
  },
  'how-we-test': {
    title: 'How we test',
    description:
      'What we tested in browsers, frameworks, large documents and Pro, what failed, what is not tested yet, and how to run it yourself.',
  },
  faq: {
    title: 'Frequently asked questions',
    description:
      'Short answers about pricing, requirements, saving, uploads, blocks, languages, themes, migration and testing, with links to the detailed guides.',
  },
  installation: {
    title: 'Installation',
    description:
      'Install the core package in a React app and load the editor styles.',
  },
  'quick-start': {
    title: 'Quick start',
    description:
      'Render an editor, add initial content, and listen for changes.',
  },
  'nextjs-rich-text-editor': {
    title: 'Next.js rich text editor',
    description:
      'Use HeroUI Editor in the Next.js App Router: a client wrapper, HeroUI styles, next/dynamic, server-rendered documents and saving to a route handler.',
  },
  'vite-rich-text-editor': {
    title: 'Vite rich text editor',
    description:
      'Use HeroUI Editor in a Vite + React app: Tailwind CSS v4 plugin, CSS import order, onChange JSON, Markdown export and theme setup.',
  },
  'remix-rich-text-editor': {
    title: 'Remix and React Router rich text editor',
    description:
      'Add a Remix rich text editor, or put the same editor in a React Router route: styles, saving through an action, Markdown and HTML export, and SSR fixes.',
  },
  'astro-rich-text-editor': {
    title: 'Astro rich text editor',
    description:
      'Use HeroUI Editor in an Astro site: React islands with client:load or client:only, Tailwind CSS v4, saving JSON, Markdown and HTML export, and the head and styles fixes.',
  },
  'sveltekit-rich-text-editor': {
    title: 'SvelteKit rich text editor',
    description:
      'Use HeroUI Editor in a SvelteKit site: mount the React editor from onMount, load HeroUI and Tailwind CSS v4 styles in order, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  'nuxt-rich-text-editor': {
    title: 'Nuxt rich text editor',
    description:
      'Use HeroUI Editor in a Nuxt app: mount the React editor from a Vue component, load HeroUI and Tailwind CSS v4 styles in order, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  'vue-rich-text-editor': {
    title: 'Vue rich text editor',
    description:
      'Use HeroUI Editor in a Vue 3 + Vite app: mount the React editor in onMounted with createRoot, set React JSX in tsconfig, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  'angular-rich-text-editor': {
    title: 'Angular rich text editor',
    description:
      'Use HeroUI Editor in an Angular app: mount the React editor in ngAfterViewInit with createRoot, enable JSX in tsconfig, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and avoid SSR errors.',
  },
  'vanilla-js-rich-text-editor': {
    title: 'Vanilla JS rich text editor',
    description:
      'Use HeroUI Editor in a plain Vite page without a framework: mount the React editor in TypeScript with createRoot, load HeroUI and Tailwind CSS v4 styles, save JSON, export Markdown and HTML, and unmount it cleanly.',
  },
  'electron-rich-text-editor': {
    title: 'Electron rich text editor',
    description:
      'Use HeroUI Editor in an Electron app: load the Vite build with loadFile, expose file open and save over preload IPC, set a CSP without unsafe-eval, and bundle styles and chunks.',
  },
  'react-rich-text-editor': {
    title: 'React rich text editor',
    description:
      'Add HeroUI Editor to a plain React app: install it, render the smallest component, and handle blog, comment and admin form drafts with JSON or Markdown.',
  },
  'tailwind-rich-text-editor': {
    title: 'Tailwind CSS rich text editor',
    description:
      'Use HeroUI Editor with Tailwind CSS v4: install, import order, @source content scanning, HeroUI and Pro themes, dark mode, style overrides and fixes.',
  },
  'source-registry': {
    title: 'Source registry',
    description:
      'Copy a working editor and toolbar into your project. Keep your changes when you update the core.',
  },
  'ai-tools': {
    title: 'AI tools',
    description:
      'Give your coding assistant the editor documentation, a skill and working examples.',
  },
  ...tutorialMeta,
  ...recipeMeta,
  blocks: {
    title: 'Blocks and formatting',
    description:
      'Headings, lists, quotes, code, tables, images, dividers, links and inline formats.',
  },
  'build-a-notion-like-editor': {
    title: 'Build a Notion-like block editor',
    description:
      'Build a Notion-like block editor with heroui-editor: slash menu, drag handles, tables, JSON and Markdown saving, comments, custom blocks, and its limits.',
  },
  'content-state': {
    title: 'Content and state',
    description:
      'Set the first content, save the document as JSON, and open it again.',
  },
  reader: {
    title: 'Show saved documents',
    description:
      'Render saved documents without the editor, on a server or in the browser.',
  },
  'open-word-files': {
    title: 'Open Word files',
    description:
      'Turn a .docx file into a document you can edit, in the browser or on a server, with a list of what was left out.',
  },
  'migrate-quill': {
    title: 'Migrate from Quill',
    description:
      'Convert saved Quill documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-tiptap': {
    title: 'Migrate from Tiptap',
    description:
      'Convert saved Tiptap, ProseMirror and Novel documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-blocknote': {
    title: 'Migrate from BlockNote',
    description:
      'Convert saved BlockNote documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-editorjs': {
    title: 'Migrate from Editor.js',
    description:
      'Convert saved Editor.js documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-slate': {
    title: 'Migrate from Slate and Plate',
    description:
      'Convert saved Slate and Plate documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-draft': {
    title: 'Migrate from Draft.js',
    description:
      'Convert saved Draft.js and react-draft-wysiwyg documents in a script or in the browser, with a list of what was not carried over.',
  },
  'migrate-prosemirror': {
    title: 'Migrate from ProseMirror',
    description:
      'Convert saved ProseMirror documents with the fromTiptap converter, with a list of what was not carried over.',
  },
  'migrate-lexical': {
    title: 'Migrate from Lexical',
    description:
      'Load a native Lexical EditorState in heroui-editor, see which nodes work as they are and what to convert first.',
  },
  'migrate-html': {
    title: 'Migrating from TinyMCE, CKEditor or Froala (HTML) to HeroUI Editor',
    description:
      'Move saved TinyMCE, CKEditor 5 or Froala HTML into heroui-editor with importHtml: what is kept or dropped, cleanup, and a browser batch converter.',
  },
  'migrate-wangeditor': {
    title: 'Migrating from wangEditor to HeroUI Editor',
    description:
      'Move saved wangEditor 5 or wangEditor-next HTML into heroui-editor with importHtml: what is kept or dropped, cleanup, and a browser batch converter.',
  },
  'migrate-umo': {
    title: 'Migrating from Umo Editor to HeroUI Editor',
    description:
      'Convert Umo Editor Tiptap JSON from getJSON() with fromTiptap: what is kept, what becomes notes, and what to check after the import.',
  },
  'migrate-vditor': {
    title: 'Migrating from Vditor to HeroUI Editor',
    description:
      'Move Vditor Markdown from getValue() into heroui-editor with importMarkdown: what is kept, what changes, and what to clean up first.',
  },
  alternatives: {
    title: 'Editor alternatives for React',
    description:
      'One page for each React editor we cover, with what it is, when to move away and what happens to saved documents.',
  },
  'draft-js-alternatives': {
    title: 'What to use after Draft.js',
    description:
      'What is left of Draft.js, and when to pick HeroUI Editor, Lexical, Tiptap or BlockNote after it.',
  },
  'tiptap-alternatives': {
    title: 'Tiptap alternatives for React',
    description:
      'When to pick another React editor instead of Tiptap, with licenses, prices, download sizes and what each does with your Tiptap documents.',
  },
  'blocknote-alternatives': {
    title: 'BlockNote alternatives for React',
    description:
      'When to pick another React editor instead of BlockNote, with licenses, prices, download sizes and what each does with your BlockNote documents.',
  },
  'quill-alternatives': {
    title: 'Quill alternatives for React',
    description:
      'When to pick another React editor instead of Quill, with licenses, prices, download sizes and what each does with your Quill documents.',
  },
  'tinymce-alternatives': {
    title: 'TinyMCE alternatives for React',
    description:
      'When to pick another React editor instead of TinyMCE, with GPL and commercial licensing, editor loads, prices and what to do with saved HTML.',
  },
  'ckeditor-alternatives': {
    title: 'CKEditor alternatives for React',
    description:
      'When to pick another React editor instead of CKEditor 5, with GPL and commercial licensing, the free plan watermark, prices and what to do with saved HTML.',
  },
  'froala-alternatives': {
    title: 'Froala alternatives for React',
    description:
      'When to pick another React editor instead of Froala, with its commercial license terms, prices, domain limits and what to do with saved HTML.',
  },
  'editorjs-alternatives': {
    title: 'Editor.js alternatives for React',
    description:
      'When to pick another React editor instead of Editor.js, with its Apache-2.0 core, separate plugin tools, missing React wrapper and saved JSON.',
  },
  'slate-alternatives': {
    title: 'Slate alternatives for React',
    description:
      'When to pick another React editor instead of Slate, with its beta status, MIT license, missing toolbar and what to do with Slate JSON.',
  },
  'prosemirror-alternatives': {
    title: 'ProseMirror alternatives for React',
    description:
      'When to pick another React editor instead of ProseMirror, with its MIT license, plain JavaScript packages, missing toolbar and ProseMirror JSON.',
  },
  'lexical-alternatives': {
    title: 'Lexical alternatives for React',
    description:
      'When to pick another React editor instead of Lexical, with its MIT license, extension packages, missing toolbar and Lexical JSON handling.',
  },
  'plate-alternatives': {
    title: 'Plate alternatives for React',
    description:
      'When to pick another React editor instead of Plate, with its Slate base, shadcn/ui workflow, MIT license, paused Plate Plus and Slate JSON.',
  },
  'wangeditor-alternatives': {
    title: 'wangEditor alternatives for React',
    description:
      'When to pick another React editor instead of wangEditor, with its MIT license, maintenance status, wangEditor-next fork and saved HTML.',
  },
  'umo-editor-alternatives': {
    title: 'Umo Editor alternatives for React',
    description:
      'When to pick another React editor instead of Umo Editor, with its Vue 3 stack, MIT license, commercial Umo Editor Next pricing and document JSON.',
  },
  'vditor-alternatives': {
    title: 'Vditor alternatives for React',
    description:
      'When to pick another React editor instead of Vditor, with its Markdown modes, MIT license, bundle size and Markdown handling.',
  },
  uploads: {
    title: 'Uploads',
    description:
      'Send images to your own server, S3-compatible storage or a third-party service.',
  },
  markdown: {
    title: 'Markdown',
    description: 'Type and paste Markdown, import it and export it.',
  },
  theming: {
    title: 'Theming',
    description:
      'Use your HeroUI colors, fonts and dark mode, or paste a theme.',
  },
  localization: {
    title: 'Localization',
    description:
      'Switch the editor interface to Chinese or nine other languages, override a few labels, and give saved documents their language and direction.',
  },
  'your-own-block': {
    title: 'Your own block',
    description:
      'Add a block of your own in one file, with menus, editing, keyboard behavior, HTML and Markdown export, and the read-only view.',
  },
  'your-own-commands': {
    title: 'Your own commands',
    description:
      'Add your own menu items, toolbar buttons, keyboard shortcuts and trigger characters to the editor, each in one file of code.',
  },
  'status-and-dates': {
    title: 'Status, dates and ratings',
    description:
      'Put a status, a date, progress or a rating between two words, in a list or a table cell, with your own names and twelve ready-made looks.',
  },
  'long-articles': {
    title: 'Long articles',
    description:
      'Long documents get a table of contents that builds itself from your headings, plus links that jump straight to any section of the page.',
  },
  extensions: {
    title: 'Extensions',
    description:
      'What an extension is, how to add a block, and how to build your own editor.',
  },
  editor: {
    title: 'Editor',
    description: 'Every Editor prop and callback, and what each one does.',
  },
  toolbar: {
    title: 'Toolbar',
    description: 'Which buttons the toolbar has, and how to use your own.',
  },
  'slash-menu': {
    title: 'Slash menu',
    description:
      'Insert a block by typing / on an empty line or after a space.',
  },
  'floating-toolbar': {
    title: 'Selection toolbar',
    description:
      'Format selected text and apply links from the selection toolbar.',
  },
  'status-bar': {
    title: 'Status bar',
    description:
      'Show word and character counts below the editor, or set a limit.',
  },
  'ai-diff': {
    title: 'AI suggestions',
    description:
      'Turn AI edits into suggestions, and accept or reject them one by one.',
  },
  comments: {
    title: 'Comments',
    description:
      'Comment on selected text, then reply and resolve in a side panel.',
  },
  commands: {
    title: 'Commands and helpers',
    description:
      'Format blocks and text, insert tables, images and dividers, and manage links.',
  },
  'keyboard-shortcuts': {
    title: 'Keyboard shortcuts',
    description: 'Keys for formats and menus, and Markdown you can type.',
  },
  accessibility: {
    title: 'Accessibility',
    description:
      'Keyboard operation, screen reader names and announcements, contrast, motion and language direction, with the limits.',
  },
  'upgrade-0-9': {
    title: 'Upgrade to 0.9',
    description:
      'Every API name that changed from 0.8 to 0.9, with the new name beside each old one and what to use instead. Old names keep working until 1.0.',
  },
  ...apiMeta,
  ...proMeta,
  roadmap: {
    title: 'Roadmap',
    description: 'What is missing, and what works today.',
  },
  changelog: {
    title: 'Changelog',
    description: 'What is new, changed and fixed in each version.',
  },
};
