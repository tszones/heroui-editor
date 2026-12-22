import { apiMeta } from './catalog-api.ts';
import { recipeMeta } from './catalog-recipes.ts';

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
  ...recipeMeta,
  blocks: {
    title: 'Blocks and formatting',
    description:
      'Headings, lists, quotes, code, tables, images, dividers, links and inline formats.',
  },
  'content-state': {
    title: 'Content and state',
    description:
      'Seed a document, save Lexical JSON, and restore a saved state.',
  },
  reader: {
    title: 'Show saved documents',
    description:
      'Render saved documents without the editor, on a server or in the browser.',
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
  uploads: {
    title: 'Uploads',
    description:
      'Connect image uploads with uploadImage, storage options and the hosted media API.',
  },
  markdown: {
    title: 'Markdown',
    description:
      'Input shortcuts and Markdown conversion with the editor’s transformers.',
  },
  theming: {
    title: 'Theming',
    description:
      'Use your HeroUI colors, fonts and dark mode, or paste a theme.',
  },
  'your-own-block': {
    title: 'Your own block',
    description:
      'Add a block in one file: menus, editing, export and the read-only view.',
  },
  'your-own-commands': {
    title: 'Your own commands',
    description:
      'Add menu items, toolbar buttons, shortcuts and trigger characters.',
  },
  extensions: {
    title: 'Extensions',
    description:
      'Understand the root extension and compose a custom Lexical editor.',
  },
  editor: {
    title: 'Editor',
    description:
      'The editor component, its props, callbacks, and composition boundary.',
  },
  toolbar: {
    title: 'Toolbar',
    description:
      'Block selection, tables, images, inline formats, history, links and dividers.',
  },
  'slash-menu': {
    title: 'Slash menu',
    description: 'Insert a block by typing / at the start of a paragraph.',
  },
  'floating-toolbar': {
    title: 'Floating toolbar',
    description:
      'Format selected text and apply links from the selection toolbar.',
  },
  'status-bar': {
    title: 'Status bar',
    description:
      'Live word and character counts for the editor and custom composers.',
  },
  'ai-diff': {
    title: 'AI diff suggestions',
    description:
      'Review pending insert, delete and replace suggestions with Accept, Reject and Undo.',
  },
  comments: {
    title: 'Comments',
    description:
      'Anchor comment threads to selected text and review them in a collapsible panel.',
  },
  commands: {
    title: 'Commands and helpers',
    description:
      'Format blocks and text, insert tables, images and dividers, and manage links.',
  },
  'keyboard-shortcuts': {
    title: 'Keyboard shortcuts',
    description:
      'Inline formatting keys, insert-menu controls, and Markdown triggers.',
  },
  'upgrade-0-9': {
    title: 'Upgrade to 0.9',
    description:
      'Every name that changed from 0.8 to 0.9. The old ones keep working until 0.10.',
  },
  ...apiMeta,
  roadmap: {
    title: 'Roadmap',
    description: 'What works today, current limits, and the project’s scope.',
  },
};
