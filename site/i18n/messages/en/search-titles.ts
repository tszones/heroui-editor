/** Titles and descriptions shown in search results and link previews. */
export const searchTitles = {
  exampleTitle: '{title}: React editor example',
  exampleDescription: '{description}',
  docs: {
    introduction: {
      title: 'What is HeroUI Editor? React block editor',
      description:
        'An open source block editor for React, built on Lexical and styled by HeroUI v3. See what it includes and how its parts fit together.',
    },
    compare: {
      title: 'React rich text editors: size and price',
      description:
        'Tiptap, BlockNote, Plate, Lexical, Quill, CKEditor and others next to heroui-editor: measured download size, price, features, and when to pick another one.',
    },
    'heroui-editor-vs-heroui-lexical-editor': {
      title: 'heroui-editor vs heroui-lexical-editor',
      description:
        'heroui-editor and dan6erbond/heroui-lexical-editor are different projects: engine, install, license, tables, comments and Word paste compared.',
    },
    'heroui-rich-text-editor': {
      title: 'HeroUI rich text editor: four options',
      description:
        'HeroUI has no free rich text editor. Compare heroui-editor, tiptop-editor, HeroUI Pro and Tiptap with a HeroUI toolbar, with code to copy.',
    },
    'how-we-test': {
      title: 'How we test: coverage and known limits',
      description:
        'Results from Chrome, Edge, Firefox and WebKit, nine frameworks, random edits, typing speed and security, with public runs and commands to repeat them.',
    },
    faq: {
      title: 'HeroUI Editor FAQ: pricing, setup, storage',
      description:
        'Quick answers about heroui-editor: free MIT core, optional Pro, React 19 requirements, JSON and Markdown export, storage, uploads, themes and migration.',
    },
    installation: {
      title: 'Install HeroUI Editor in a React app',
      description:
        'Install the editor in a React 19 project with HeroUI v3 and Tailwind CSS v4, load its styles, and run the doctor to catch conflicting CSS.',
    },
    'quick-start': {
      title: 'Quick start: rich text editor in React',
      description:
        'Render the editor, give it a starting document and listen for changes, with code you can paste into your app.',
    },
    'nextjs-rich-text-editor': {
      title: 'Next.js rich text editor: App Router setup',
      description:
        'Add HeroUI Editor to a Next.js App Router app: client wrapper, HeroUI styles, next/dynamic, DocumentReader on the server and a save route.',
    },
    'vite-rich-text-editor': {
      title: 'Vite + React rich text editor setup',
      description:
        'Add HeroUI Editor to a Vite + React app: Tailwind CSS v4 plugin, CSS import order, onChange JSON, Markdown export, theme and common fixes.',
    },
    'remix-rich-text-editor': {
      title: 'Remix and React Router rich text editor',
      description:
        'Add HeroUI Editor to a Remix or React Router route: styles, a loader and action that save JSON, Markdown and HTML export, and the SSR fixes.',
    },
    'astro-rich-text-editor': {
      title: 'Astro rich text editor: React islands',
      description:
        'Add HeroUI Editor to an Astro site: a React island with client:load or client:only, Tailwind CSS v4 styles, saving JSON and exporting Markdown and HTML.',
    },
    'sveltekit-rich-text-editor': {
      title: 'SvelteKit rich text editor: React island',
      description:
        'Add HeroUI Editor to a SvelteKit page: a React island in onMount, Tailwind CSS v4 styles, saving JSON, Markdown and HTML export, and SSR fixes.',
    },
    'nuxt-rich-text-editor': {
      title: 'Nuxt rich text editor: React island setup',
      description:
        'Add HeroUI Editor to a Nuxt app: mount a React island in a Vue component, Tailwind CSS v4 styles, saving JSON, Markdown and HTML export, and SSR fixes.',
    },
    'vue-rich-text-editor': {
      title: 'Vue rich text editor: Vue 3 + Vite setup',
      description:
        'Add HeroUI Editor to a Vue 3 + Vite app: a React island in onMounted, React JSX in tsconfig, Tailwind CSS v4 styles, saving JSON and exporting Markdown.',
    },
    'angular-rich-text-editor': {
      title: 'Angular rich text editor: React island',
      description:
        'Add HeroUI Editor to an Angular app: a React island in ngAfterViewInit, JSX in tsconfig, Tailwind CSS v4 styles, saving JSON and exporting Markdown.',
    },
    'vanilla-js-rich-text-editor': {
      title: 'Vanilla JS rich text editor: plain TS',
      description:
        'Add HeroUI Editor to a plain Vite page without a framework: mount the React editor from vanilla TypeScript, load Tailwind CSS v4 styles, and save JSON.',
    },
    'electron-rich-text-editor': {
      title: 'Electron rich text editor: desktop setup',
      description:
        'Add HeroUI Editor to an Electron app: load the Vite build with loadFile, expose open and save over preload IPC, and set a CSP without unsafe-eval.',
    },
    'react-rich-text-editor': {
      title: 'React rich text editor: plain React setup',
      description:
        'Add HeroUI Editor to a plain React app: install it, render the smallest component, and handle blog, comment and admin form drafts with JSON or Markdown.',
    },
    'tailwind-rich-text-editor': {
      title: 'Tailwind CSS v4 rich text editor setup',
      description:
        'Use HeroUI Editor with Tailwind CSS v4: install, import order, @source content scanning, HeroUI and Pro themes, dark mode, style overrides and fixes.',
    },
    'source-registry': {
      title: 'Copy the editor and toolbar source',
      description:
        'Copy a working editor and toolbar into your project, change them freely and keep your edits when the core package updates.',
    },
    'ai-tools': {
      title: 'AI tools',
      description:
        'Give Claude Code, Codex or Cursor the editor documentation, an installable skill, an MCP server and examples that run.',
    },
    blocks: {
      title: 'Editor blocks: headings, tables, images',
      description:
        'Every block and text format in HeroUI Editor, live on the page: headings, lists, quotes, code, tables, images and links.',
    },
    'build-a-notion-like-editor': {
      title: 'Build a Notion-like block editor in React',
      description:
        'Build a Notion-like block editor with heroui-editor: slash menu, drag handles, tables, JSON and Markdown saving, comments, custom blocks, and its limits.',
    },
    'content-state': {
      title: 'Save and restore editor content as JSON',
      description:
        'Start from an existing document, save the Lexical JSON as the reader types, and load it again later.',
    },
    reader: {
      title: 'Show saved content without the editor',
      description:
        'Render saved documents in a React server component or in the browser, without loading the editor, with the same look and a table of contents.',
    },
    'migrate-quill': {
      title: 'Migrate from Quill to a Lexical editor',
      description:
        'Convert saved Quill documents in a script or in the browser, and get a list of what did not carry over.',
    },
    'migrate-draft': {
      title: 'Migrate from Draft.js to a Lexical editor',
      description:
        'Convert saved Draft.js and react-draft-wysiwyg documents in a script or in the browser, and get a list of what did not carry over.',
    },
    'migrate-prosemirror': {
      title: 'Migrate ProseMirror to a Lexical editor',
      description:
        'Convert ProseMirror JSON from doc.toJSON() with fromTiptap, see which nodes, marks and tables are kept, and list what was dropped.',
    },
    'migrate-lexical': {
      title: 'Migrate from Lexical to heroui-editor',
      description:
        'Load a native Lexical EditorState in heroui-editor, see which nodes work as they are, and what to convert before defaultValue.',
    },
    'migrate-html': {
      title: 'Migrate TinyMCE, CKEditor or Froala HTML',
      description:
        'Move TinyMCE, CKEditor 5 or Froala HTML into heroui-editor with importHtml, with what is kept or dropped, cleanup steps and a browser batch script.',
    },
    'migrate-wangeditor': {
      title: 'Migrate wangEditor documents to Lexical',
      description:
        'Move saved wangEditor 5 and wangEditor-next HTML into heroui-editor with importHtml: what is kept and dropped, cleanup steps and a batch converter.',
    },
    'migrate-umo': {
      title: 'Migrate Umo Editor to a Lexical editor',
      description:
        'Convert Umo Editor getJSON() documents with fromTiptap: see which Tiptap nodes, tables, math and frames are kept, and which are listed in notes.',
    },
    'migrate-vditor': {
      title: 'Migrate Vditor Markdown to a Lexical editor',
      description:
        'Move Vditor Markdown from getValue() into heroui-editor with importMarkdown: what is kept, dropped or needs cleanup, plus front matter and math.',
    },
    alternatives: {
      title: 'Open source editor alternatives for React',
      description:
        'React editor alternatives: Tiptap, BlockNote, ProseMirror, Plate, Lexical, wangEditor, Umo Editor, Vditor and more, with licenses and migration.',
    },
    'draft-js-alternatives': {
      title: 'Draft.js alternatives for React',
      description:
        'Draft.js is archived. When to pick HeroUI Editor, Lexical, Tiptap or BlockNote, and what each does with your old documents.',
    },
    'tiptap-alternatives': {
      title: 'Open source Tiptap alternatives for React',
      description:
        'Compare open source Tiptap alternatives for React: heroui-editor, BlockNote, Plate and Lexical, with licenses, prices, sizes and migration.',
    },
    'blocknote-alternatives': {
      title: 'Open source BlockNote alternatives',
      description:
        'Compare open source BlockNote alternatives for React: heroui-editor, Tiptap, Plate and Lexical, with licenses, prices, download sizes and migration.',
    },
    'quill-alternatives': {
      title: 'Open source Quill alternatives for React',
      description:
        'Compare Quill and react-quill with heroui-editor, Tiptap, Plate and Lexical: maintenance, React 19 support, licenses, prices and migration.',
    },
    'tinymce-alternatives': {
      title: 'Open source TinyMCE alternatives for React',
      description:
        'Compare TinyMCE with heroui-editor, Tiptap, CKEditor 5 and Lexical: GPL and commercial licensing, editor loads, prices and HTML import.',
    },
    'ckeditor-alternatives': {
      title: 'Open source CKEditor alternatives',
      description:
        'Compare CKEditor 5 with heroui-editor, Tiptap, TinyMCE and Plate: GPL and commercial licensing, the free plan watermark, prices and HTML import.',
    },
    'froala-alternatives': {
      title: 'Open source Froala alternatives for React',
      description:
        'Compare Froala with heroui-editor, Tiptap, TinyMCE and CKEditor 5: commercial licenses, prices, domain limits, included features and HTML import.',
    },
    'editorjs-alternatives': {
      title: 'Open source Editor.js alternatives',
      description:
        'Compare Editor.js and its plugin tools with heroui-editor, Tiptap, Plate and Lexical: Apache-2.0 core, React support, prices and JSON migration.',
    },
    'slate-alternatives': {
      title: 'Open source Slate alternatives for React',
      description:
        'Compare Slate with heroui-editor, Plate, Lexical and Tiptap: beta status, MIT license, missing toolbar, collaboration options and JSON migration.',
    },
    'prosemirror-alternatives': {
      title: 'Open source ProseMirror alternatives',
      description:
        'Compare ProseMirror with heroui-editor, Tiptap, Lexical and Plate: MIT license, plain JavaScript packages, migration and React support.',
    },
    'lexical-alternatives': {
      title: 'Open source Lexical alternatives for React',
      description:
        'Compare Lexical with heroui-editor, Tiptap, Plate and BlockNote: MIT license, React support, free collaboration and Lexical JSON migration.',
    },
    'plate-alternatives': {
      title: 'Open source Plate alternatives for React',
      description:
        'Compare Plate with heroui-editor, Lexical, Tiptap and Slate: Slate base, MIT license, shadcn/ui workflow, Plate Plus status and migration.',
    },
    'wangeditor-alternatives': {
      title: 'Open source wangEditor alternatives',
      description:
        'Compare wangEditor and wangEditor-next with heroui-editor, Tiptap and Lexical: maintenance, MIT license, React support and HTML migration.',
    },
    'umo-editor-alternatives': {
      title: 'Open source Umo Editor alternatives',
      description:
        'Compare Umo Editor with heroui-editor, Tiptap, Plate and CKEditor 5: Vue 3 support, MIT license, commercial pricing and document migration.',
    },
    'vditor-alternatives': {
      title: 'Open source Vditor alternatives for React',
      description:
        'Compare Vditor with heroui-editor, Tiptap and Lexical: Markdown modes, MIT license, bundle size, React support and Markdown import.',
    },
    uploads: {
      title: 'Image uploads in a React editor',
      description:
        'Send images to your own server, R2 or S3 with uploadImage, and show a clear error when a file is refused.',
    },
    markdown: {
      title: 'Markdown import, export and shortcuts',
      description:
        'Type Markdown and see it formatted as you write, or convert a whole document to and from a Markdown string while keeping lists, tables and code.',
    },
    theming: {
      title: 'Tailwind CSS v4 theming with HeroUI tokens',
      description:
        'The editor follows your HeroUI colors, radius and fonts in light and dark mode. See which variables it reads and how to change them.',
    },
    localization: {
      title: 'Localize the HeroUI Editor interface',
      description:
        'Switch the editor interface to Chinese or nine other shipped languages, override a few labels, load locales on demand, and localize read-only documents.',
    },
    extensions: {
      title: 'Compose a custom Lexical editor',
      description:
        'What the root extension provides, and how to build your own Lexical 0.54 editor from the same nodes, theme and behavior, without the default toolbar.',
    },
    editor: {
      title: 'Editor component: props and callbacks',
      description:
        'All props and callbacks of the Editor component, from toolbar and placeholder to read-only mode, and when to compose the parts yourself instead.',
    },
    toolbar: {
      title: 'Lexical toolbar component for React',
      description:
        'A ready toolbar for block types, tables, images, inline formats, history and links. Use it whole or pick the groups you need.',
    },
    'slash-menu': {
      title: 'Slash command menu for a React editor',
      description:
        'Type / to insert a heading, list, table or any other block. Filter by typing and choose with the keyboard.',
    },
    'floating-toolbar': {
      title: 'Selection toolbar on text selection',
      description:
        'Select text to format it, change colors or add a link without leaving the line. See how to turn the selection toolbar on, customize it or compose it.',
    },
    'status-bar': {
      title: 'Word and character count for the editor',
      description:
        'Show live word and character counts under the default editor or inside your own composition, with an optional limit that highlights extra text.',
    },
    'ai-diff': {
      title: 'Accept or reject AI edits in React',
      description:
        'Show AI changes as insertions, deletions and replacements in the document, and let people accept, reject or undo each one.',
    },
    comments: {
      title: 'Comment threads in a React editor',
      description:
        'Attach comment threads to selected text, reply in a side panel and save them together with the document.',
    },
    commands: {
      title: 'Editor commands and helper functions',
      description:
        'Format blocks and text, insert tables, images and dividers, and manage links from your own buttons with the editor commands and helper functions.',
    },
    'keyboard-shortcuts': {
      title: 'Editor keyboard shortcuts',
      description:
        'Every formatting key, insert-menu control and Markdown trigger in HeroUI Editor, listed for macOS and Windows or Linux, with a live editor to try them.',
    },
    accessibility: {
      title: 'Accessibility and keyboard in React',
      description:
        'Keyboard operation, screen reader roles and announcements, contrast, reduced motion and right-to-left text, with what we tested and the limits.',
    },
    roadmap: {
      title: 'Roadmap: what works and what comes next',
      description:
        'What HeroUI Editor does today, which blocks and features are planned next, and what stays out of scope, including real-time collaboration and export.',
    },
    changelog: {
      title: 'Changelog: what is new in each version',
      description:
        'New features, bug fixes and breaking changes in every version of heroui-editor on npm, from the first release to the current 0.12.2.',
    },
  },
};
