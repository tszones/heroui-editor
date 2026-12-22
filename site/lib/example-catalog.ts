import type { ExampleEntry } from './example-entry.ts';

export const defaultExampleId = 'basic-editor';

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
    id: 'plain-editor',
    title: 'Plain editor',
    description:
      'No toolbar, slash menu, or floating toolbar. Markdown shortcuts still work.',
    category: 'Writing',
  },
  {
    id: 'compact-editor',
    title: 'Compact editor',
    description: 'A short note field. Select text to format it, or type /.',
    category: 'Writing',
  },
  {
    id: 'simple-editor',
    title: 'Simple editor',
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
  {
    id: 'link-paste',
    title: 'Paste a link',
    description: 'Paste a URL on its own or over words you want to keep.',
    category: 'Formatting',
  },
  {
    id: 'block-formatting',
    title: 'Alignment and lists',
    description:
      'Center a paragraph, then indent a list from the toolbar or with Tab.',
    category: 'Formatting',
  },
  {
    id: 'code-block',
    title: 'Code block',
    description: 'A fenced code block with a language attribute.',
    category: 'Formatting',
  },
  {
    id: 'mermaid',
    title: 'Mermaid diagram',
    description:
      'A mermaid code block renders the diagram under the source as you type.',
    category: 'Blocks',
  },
  {
    id: 'ai-diff',
    title: 'AI suggestions (mock)',
    description:
      'Generate reviewable mock AI edits, accept or reject each change, then export the final draft.',
    category: 'Document',
  },
  {
    id: 'comments',
    title: 'Comments',
    description:
      'Select text to start a thread, then reply, jump to its highlight or delete with confirmation.',
    category: 'Document',
  },
  {
    id: 'find-replace',
    title: 'Find and replace',
    description:
      'Search across formats, tables and code, then replace one match or all of them.',
    category: 'Document',
  },
  {
    id: 'slash-menu',
    title: 'Slash menu',
    description: 'Type / to insert a block, or keep typing to filter the list.',
    category: 'Blocks',
  },
  {
    id: 'block-gutter',
    title: 'Block handle',
    description: 'Convert, color, copy, move or drag a block by its handle.',
    category: 'Blocks',
  },
  {
    id: 'floating-toolbar',
    title: 'Floating toolbar',
    description:
      'Select text and format it in place, without the fixed toolbar.',
    category: 'Blocks',
  },
  {
    id: 'markdown',
    title: 'Markdown',
    description:
      'Import a Markdown string and export the live document back out.',
    category: 'Document',
  },
  {
    id: 'content-state',
    title: 'Content state',
    description: 'Save a JSON snapshot, keep editing, then restore it.',
    category: 'Document',
  },
  {
    id: 'document-reader',
    title: 'Show a saved document',
    description:
      'A published article drawn from its JSON, with a table of contents and no editor on the page.',
    category: 'Document',
  },
  {
    id: 'read-only-editor',
    title: 'Read only',
    description:
      'Formatting stays visible. Editing is off, and text can still be copied.',
    category: 'Document',
  },
  {
    id: 'keyboard-shortcuts',
    title: 'Keyboard shortcuts',
    description:
      'Markdown triggers and the usual formatting shortcuts, with no toolbar.',
    category: 'Document',
  },
  {
    id: 'commands',
    title: 'Commands',
    description: 'Drive block type and inline format from your own buttons.',
    category: 'Document',
  },
  {
    id: 'custom-composition',
    title: 'Custom composition',
    description:
      'Assemble the toolbar, slash menu, and floating toolbar yourself.',
    category: 'Document',
  },
];
