import { apiReferencePages } from './doc-catalog-api.ts';
import { recipePages } from './doc-catalog-recipes.ts';

export const docGroups = [
  'Getting started',
  'Recipes',
  'Guides',
  'Components',
  'Reference',
  'API',
  'Project',
] as const;

export type DocGroup = (typeof docGroups)[number];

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
  ...recipePages,
  {
    slug: 'blocks',
    group: 'Guides',
    title: 'Blocks and formatting',
    description:
      'Headings, lists, quotes, code, tables, images, dividers, links and inline formats.',
  },
  {
    slug: 'content-state',
    group: 'Guides',
    title: 'Content and state',
    description:
      'Seed a document, save Lexical JSON, and restore a saved state.',
  },
  {
    slug: 'reader',
    group: 'Guides',
    title: 'Show saved documents',
    description:
      'Render saved documents without the editor, on a server or in the browser.',
  },
  {
    slug: 'migrate-quill',
    group: 'Guides',
    title: 'Migrate from Quill',
    description:
      'Convert saved Quill documents in a script or in the browser, with a list of what was not carried over.',
  },
  {
    slug: 'migrate-tiptap',
    group: 'Guides',
    title: 'Migrate from Tiptap',
    description:
      'Convert saved Tiptap, ProseMirror and Novel documents in a script or in the browser, with a list of what was not carried over.',
  },
  {
    slug: 'migrate-blocknote',
    group: 'Guides',
    title: 'Migrate from BlockNote',
    description:
      'Convert saved BlockNote documents in a script or in the browser, with a list of what was not carried over.',
  },
  {
    slug: 'migrate-editorjs',
    group: 'Guides',
    title: 'Migrate from Editor.js',
    description:
      'Convert saved Editor.js documents in a script or in the browser, with a list of what was not carried over.',
  },
  {
    slug: 'migrate-slate',
    group: 'Guides',
    title: 'Migrate from Slate and Plate',
    description:
      'Convert saved Slate and Plate documents in a script or in the browser, with a list of what was not carried over.',
  },
  {
    slug: 'uploads',
    group: 'Guides',
    title: 'Uploads',
    description:
      'Connect image uploads with uploadImage, storage options and the hosted media API.',
  },
  {
    slug: 'markdown',
    group: 'Guides',
    title: 'Markdown',
    description:
      'Input shortcuts and Markdown conversion with the editor’s transformers.',
  },
  {
    slug: 'theming',
    group: 'Guides',
    title: 'Theming',
    description:
      'Use your HeroUI colors, fonts and dark mode, or paste a theme.',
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
    slug: 'extensions',
    group: 'Guides',
    title: 'Extensions',
    description:
      'Understand the root extension and compose a custom Lexical editor.',
  },
  {
    slug: 'editor',
    group: 'Components',
    title: 'Editor',
    description:
      'The editor component, its props, callbacks, and composition boundary.',
  },
  {
    slug: 'toolbar',
    group: 'Components',
    title: 'Toolbar',
    description:
      'Block selection, tables, images, inline formats, history, links and dividers.',
  },
  {
    slug: 'slash-menu',
    group: 'Components',
    title: 'Slash menu',
    description: 'Insert a block by typing / at the start of a paragraph.',
  },
  {
    slug: 'floating-toolbar',
    group: 'Components',
    title: 'Floating toolbar',
    description:
      'Format selected text and apply links from the selection toolbar.',
  },
  {
    slug: 'status-bar',
    group: 'Components',
    title: 'Status bar',
    description:
      'Live word and character counts for the editor and custom composers.',
  },
  {
    slug: 'ai-diff',
    group: 'Components',
    title: 'AI diff suggestions',
    description:
      'Review pending insert, delete and replace suggestions with Accept, Reject and Undo.',
  },
  {
    slug: 'comments',
    group: 'Components',
    title: 'Comments',
    description:
      'Anchor comment threads to selected text and review them in a collapsible panel.',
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
    description:
      'Inline formatting keys, insert-menu controls, and Markdown triggers.',
  },
  ...apiReferencePages,
  {
    slug: 'upgrade-0-9',
    group: 'Project',
    title: 'Upgrade to 0.9',
    description:
      'Every name that changed from 0.8 to 0.9. The old ones keep working until 0.10.',
  },
  {
    slug: 'roadmap',
    group: 'Project',
    title: 'Roadmap',
    description: 'What works today, current limits, and the project’s scope.',
  },
] as const satisfies readonly {
  slug: string;
  title: string;
  description: string;
  group: DocGroup;
}[];
