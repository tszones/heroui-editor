/** Pages written from the types: `bun run api`. */
export const apiReferencePages = [
  {
    slug: 'api-editor',
    group: 'API',
    title: 'Editor and settings',
    description:
      'The Editor component with every prop, the hooks that read its state, and its texts in your language.',
  },
  {
    slug: 'api-content',
    group: 'API',
    title: 'Import and export',
    description:
      'Turn a document into HTML, Markdown or plain text, and bring content in from other places.',
  },
  {
    slug: 'api-text',
    group: 'API',
    title: 'Text, links and find',
    description:
      'Formats, fonts and colors of the selected text, links, and find and replace.',
  },
  {
    slug: 'api-blocks',
    group: 'API',
    title: 'Blocks and tables',
    description:
      'Change, move, copy and insert blocks, images and tables, and build your own block menu.',
  },
  {
    slug: 'api-media',
    group: 'API',
    title: 'Images, video and files',
    description:
      'Insert images, videos and files, follow their uploads, and build a toolbar for images.',
  },
  {
    slug: 'api-extend',
    group: 'API',
    title: 'Your own blocks and commands',
    description:
      'Add a block, a menu entry, a shortcut or a menu that opens while typing, each written in one place.',
  },
  {
    slug: 'api-block-styles',
    group: 'API',
    title: 'Block style parts',
    description:
      'Give writers several looks for a block, and build them from ready-made parts.',
  },
  {
    slug: 'api-toolbars',
    group: 'API',
    title: 'Toolbars and menus',
    description:
      'Buttons, menus and panels for a toolbar, a selection toolbar or a slash menu of your own.',
  },
  {
    slug: 'api-review',
    group: 'API',
    title: 'Review',
    description:
      'Read and write comments, and suggest changes that a person accepts or rejects.',
  },
  {
    slug: 'api-reader',
    group: 'API',
    title: 'Reader functions',
    description:
      'Show a saved document without the editor, and get its headings, summary and reading time.',
  },
  {
    slug: 'api-nodes',
    group: 'API',
    title: 'Nodes and Lexical',
    description:
      'Create the editor’s own nodes in code, and the parts of Lexical you need for a node of your own.',
  },
] as const;
