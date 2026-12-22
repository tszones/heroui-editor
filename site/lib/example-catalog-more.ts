import type { ExampleEntry } from './example-entry.ts';

/** The second half of the catalog, in the order the examples page shows. */
export const moreExamples: ExampleEntry[] = [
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
    title: 'Selection toolbar',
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
    title: 'Save and restore',
    description: 'Save a JSON snapshot, keep editing, then restore it.',
    category: 'Document',
  },
  {
    id: 'block-editor',
    title: 'Only the blocks you need',
    description:
      'Headings, lists and links in an editor a third smaller. Import another block to add it.',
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
    id: 'heading-links',
    title: 'Links to headings',
    description: 'Point at a heading and copy the link to its section.',
    category: 'Document',
  },
  {
    id: 'fullscreen',
    title: 'Full screen',
    description:
      'Let the editor fill the window while you write. Escape goes back.',
    category: 'Writing',
  },
  {
    id: 'source-view',
    title: 'Source view',
    description: 'Switch between writing and the Markdown or HTML source.',
    category: 'Document',
  },
  {
    id: 'variables',
    title: 'Variables',
    description:
      'Type {{ to insert a name or company, then fill it in when the email is sent.',
    category: 'Writing',
  },
  {
    id: 'list-numbering',
    title: 'List numbers',
    description:
      'Start at any number, use letters, and continue the previous list.',
    category: 'Blocks',
  },
  {
    id: 'custom-composition',
    title: 'Build your own',
    description:
      'Assemble the toolbar, slash menu, and selection toolbar yourself.',
    category: 'Document',
  },
];
