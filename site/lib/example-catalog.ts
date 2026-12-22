import { moreExamples } from './example-catalog-more.ts';
import type { ExampleEntry } from './example-entry.ts';

/** Live examples that exist in `site/examples`. Disabled variants stay on their docs pages. */
export const exampleCatalog: ExampleEntry[] = [
  {
    id: 'basic-editor',
    title: 'Editor',
    description: 'The default writing surface, with the formatting toolbar.',
    category: 'Writing',
  },
  {
    id: 'seeded-editor',
    title: 'Seeded document',
    description:
      'Start from headings, a list, and a quote instead of an empty page.',
    category: 'Writing',
  },
  {
    id: 'writing-tools',
    title: 'Mentions and suggestions',
    description:
      'Use @ for people, : for emoji and rel for saved phrases. Right-click a block for actions.',
    category: 'Writing',
  },
  {
    id: 'character-limit',
    title: 'Character limit',
    description: 'Edit the highlighted overflow to fit a short description.',
    category: 'Document',
  },
  {
    id: 'allowed-blocks',
    title: 'Limited blocks',
    description: 'A comment box that takes lists, quotes and code only.',
    category: 'Document',
  },
  {
    id: 'regions',
    title: 'Cards, columns and collapsible sections',
    description:
      'Tab between regions or use the disclosure arrow to hide the answer.',
    category: 'Blocks',
  },
  {
    id: 'embeds',
    title: 'Media embeds',
    description:
      'Paste a YouTube, Figma or X link on an empty line. YouTube loads by default; Figma and X load on demand.',
    category: 'Blocks',
  },
  {
    id: 'equations',
    title: 'Equations',
    description:
      'Open a formula to edit its LaTeX, or insert an inline or display equation.',
    category: 'Blocks',
  },
  {
    id: 'annotations',
    title: 'Ruby annotations',
    description:
      'Select a word, then choose Insert and Ruby annotation. Click a reading to edit it.',
    category: 'Formatting',
  },
  {
    id: 'feedback',
    title: 'Polls and reviews',
    description:
      'Choose answers or rate a draft. The choices stay in this document.',
    category: 'Blocks',
  },
  {
    id: 'right-to-left',
    title: 'Right-to-left writing',
    description:
      'Use an Arabic locale and supply translated labels for the controls you show.',
    category: 'Writing',
  },
  {
    id: 'tables',
    title: 'Tables',
    description:
      'Edit cells, change headers and insert or remove rows and columns.',
    category: 'Blocks',
  },
  {
    id: 'images',
    title: 'Images',
    description:
      'Insert by URL or choose a local image. Files stay in this browser.',
    category: 'Blocks',
  },
  {
    id: 'files',
    title: 'Videos and files',
    description:
      'Type /video or /file, or drop files into the text. Files stay in this browser.',
    category: 'Blocks',
  },
  {
    id: 'plain-editor',
    title: 'No toolbar',
    description:
      'No toolbar, slash menu, or selection toolbar. Markdown shortcuts still work.',
    category: 'Writing',
  },
  {
    id: 'compact-editor',
    title: 'Short note field',
    description: 'A short note field. Select text to format it, or type /.',
    category: 'Writing',
  },
  {
    id: 'simple-editor',
    title: 'Short toolbar',
    description: 'A short formatting toolbar above the note.',
    category: 'Writing',
  },
  {
    id: 'toolbar-top',
    title: 'Toolbar top',
    description: 'The formatting toolbar sits above the document.',
    category: 'Writing',
  },
  {
    id: 'toolbar-bottom',
    title: 'Toolbar bottom',
    description: 'The formatting toolbar sits below the document.',
    category: 'Writing',
  },
  {
    id: 'inline-formats',
    title: 'Inline formats',
    description:
      'Highlight text, use superscript or subscript, and clear formatting.',
    category: 'Formatting',
  },
  ...moreExamples,
];
