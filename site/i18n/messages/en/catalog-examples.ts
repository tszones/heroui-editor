export const exampleCategories = {
  Writing: 'Writing',
  Formatting: 'Formatting',
  Blocks: 'Blocks',
  Document: 'Document',
};

export const exampleMeta = {
  'basic-editor': {
    title: 'Editor',
    description:
      'The default HeroUI Editor writing surface with the full formatting toolbar, headings, lists, links and undo history, ready to edit in the browser.',
  },
  'seeded-editor': {
    title: 'Seeded document',
    description:
      'Start from a prepared document with a heading, a bulleted list and a quote instead of an empty page, then keep typing to see how initial content loads.',
  },
  'writing-tools': {
    title: 'Mentions and suggestions',
    description:
      'Type @ to mention people, : for emoji and rel for saved phrases, then right-click a block for actions. Copy the React source from this live editor.',
  },
  'character-limit': {
    title: 'Character limit',
    description:
      'Edit the highlighted overflow to fit a strict character limit, with live counts and an optional status bar, then copy the React component into your app.',
  },
  'allowed-blocks': {
    title: 'Limited blocks',
    description:
      'A comment box that allows only lists, quotes and code blocks. Try the restricted toolbar and paste behavior, then copy the React source into your own app.',
  },
  regions: {
    title: 'Cards, columns, collapsible sections',
    description:
      'Tab between cards, columns and collapsible sections, then use the arrow to hide the answer. All regions share one Lexical history and undo stack.',
  },
  embeds: {
    title: 'Media embeds',
    description:
      'Paste a YouTube, Figma or X link on an empty line. YouTube embeds load by default, while Figma and X load on demand, keeping the rest of the page light.',
  },
  equations: {
    title: 'Equations',
    description:
      'Insert an inline or display equation, then click the formula to edit its LaTeX source. Try the math input in this live editor and copy the React code.',
  },
  annotations: {
    title: 'Ruby annotations',
    description:
      'Select a word, then choose Insert and Ruby annotation to add a reading above it. Click a reading to edit it, try the live editor and copy the React code.',
  },
  feedback: {
    title: 'Polls and reviews',
    description:
      'Add polls and star ratings to a draft: choose answers or rate a paragraph, and the choices stay inside the document as editable content you can save.',
  },
  'right-to-left': {
    title: 'Right-to-left writing',
    description:
      'Switch to an Arabic locale and right-to-left layout, then supply translated labels for the controls you show. Copy the React setup and message overrides.',
  },
  tables: {
    title: 'Tables',
    description:
      'Edit table cells, change header rows and insert or remove rows and columns from the toolbar or row handles. Try live table editing and copy the React code.',
  },
  images: {
    title: 'Images',
    description:
      'Insert an image by URL or pick a local file, resize it and add a caption. Uploaded files stay in this browser, and the React example is ready to copy.',
  },
  files: {
    title: 'Videos and files',
    description:
      'Type /video or /file, or drop a video or attachment into the text. Files stay in this browser, and the React source shows how to handle uploads yourself.',
  },
  'heading-links': {
    title: 'Links to headings',
    description:
      'Hover a heading to copy a direct link to its section, with the anchor updated as you type. Try the live editor and copy the React code for your app.',
  },
  fullscreen: {
    title: 'Full screen',
    description:
      'Let the editor fill the browser window while you write and press Escape to return to the page. Try full screen in the live editor and copy the React code.',
  },
  'source-view': {
    title: 'Source view',
    description:
      'Switch between the rich writing view and the Markdown or HTML source, edit the text directly and see it converted back. Copy the React example.',
  },
  variables: {
    title: 'Variables',
    description:
      'Type {{ to insert a variable for a name or company, then fill it in when the email is sent. Try the suggestion menu and copy the React example.',
  },
  'list-numbering': {
    title: 'List numbers',
    description:
      'Start a list at any number, switch between numbers, letters and Roman numerals, and continue the previous list. Try the formatting and copy the React code.',
  },
  'plain-editor': {
    title: 'No toolbar',
    description:
      'A bare editor with no toolbar, slash menu or selection toolbar, while Markdown shortcuts still work. Try typing and copy this small React component.',
  },
  'compact-editor': {
    title: 'Short note field',
    description:
      'A compact note field for short messages: select text to format it, or type / for blocks. Try it in the live editor and copy the React component.',
  },
  'simple-editor': {
    title: 'Short toolbar',
    description:
      'A short formatting toolbar above a small note, with just the basic inline styles. Try writing in the live editor and copy the React component for your app.',
  },
  'toolbar-top': {
    title: 'Toolbar top',
    description:
      'Place the formatting toolbar above the document instead of below it. Try the layout in the live editor and copy the React props for your own editor.',
  },
  'toolbar-bottom': {
    title: 'Toolbar bottom',
    description:
      'Place the formatting toolbar below the document instead of above it. Try the layout in the live editor and copy the React props for your own editor.',
  },
  'inline-formats': {
    title: 'Inline formats',
    description:
      'Apply highlights, subscript, superscript and other inline formats to selected text, then clear formatting. Try each control and copy the React example.',
  },
  'link-paste': {
    title: 'Paste a link',
    description:
      'Paste a URL on its own line to create a link, or paste it over selected words to keep the text and attach the address. Try it live and copy the React code.',
  },
  'block-formatting': {
    title: 'Alignment and lists',
    description:
      'Center or align a paragraph, then indent a list from the toolbar or with Tab. Try the block controls in the live editor and copy the React source.',
  },
  'code-block': {
    title: 'Code block',
    description:
      'Write a fenced code block with a language attribute, syntax highlighting and optional line wrapping. Try the code block and copy the React source.',
  },
  mermaid: {
    title: 'Mermaid diagram',
    description:
      'A Mermaid code block renders the diagram under its source as you type. Try editing the diagram in the live editor and copy the React component.',
  },
  'ai-diff': {
    title: 'AI suggestions (mock)',
    description:
      'Generate reviewable mock AI edits, accept or reject each insertion or deletion, then export the final draft. Try the review flow and copy the React source.',
  },
  comments: {
    title: 'Comments',
    description:
      'Select text to start a comment thread, reply beside the document, jump to the highlighted text or delete with confirmation. Try the React comments demo.',
  },
  'find-replace': {
    title: 'Find and replace',
    description:
      'Search across formats, tables and code, then replace one match or all of them with live highlighting. Try find and replace and copy the React code.',
  },
  'open-word': {
    title: 'Open Word documents',
    description: 'Drop a .docx file into the editor and go on editing it.',
  },
  'own-blocks': {
    title: 'Your own blocks',
    description: 'A product card, a poll and a ticket, each made in one file.',
  },
  'own-commands': {
    title: 'Your own commands',
    description: 'Insert the date from a menu, a button or a shortcut.',
  },
  'suggestion-menus': {
    title: 'Custom suggestion menus',
    description:
      'Use # for topics and $ for asynchronous currency suggestions.',
  },
  'slash-menu': {
    title: 'Slash menu',
    description:
      'Type / to open the slash command menu and insert a heading, list, table or other block, or keep typing to filter the list. Copy the React example.',
  },
  'block-gutter': {
    title: 'Block handle',
    description:
      'Use the block handle to convert, color, copy, move or drag a block, with keyboard shortcuts for rearranging content. Try it live and copy the React source.',
  },
  'floating-toolbar': {
    title: 'Selection toolbar',
    description:
      'Select text to format it in place with the floating selection toolbar, without a fixed toolbar taking space. Try it in the live editor now.',
  },
  markdown: {
    title: 'Markdown',
    description:
      'Import a Markdown string into the editor and export the live document back out, keeping headings, lists and tables. Copy the React example.',
  },
  'content-state': {
    title: 'Save and restore',
    description:
      'Save a JSON snapshot of the current document, keep editing, then restore the saved version. Try the state flow in the live editor and copy the code.',
  },
  'block-editor': {
    title: 'Only the blocks you need',
    description:
      'Headings, lists and links in an editor a third smaller, then import another block to add it. Try the lighter build and copy the React setup for your app.',
  },
  'document-reader': {
    title: 'Show a saved document',
    description:
      'A published article drawn from saved JSON, with a table of contents and no editor loaded on the page. Try the reader view and copy the React example.',
  },
  'read-only-editor': {
    title: 'Read only',
    description:
      'Keep formatting visible while editing is turned off, with text that can still be selected and copied. Try the read-only editor and copy the React setup.',
  },
  'keyboard-shortcuts': {
    title: 'Keyboard shortcuts',
    description:
      'Use Markdown triggers and the usual formatting shortcuts with no toolbar, covering bold, italic, links, lists and undo. Copy the React keyboard example.',
  },
  commands: {
    title: 'Commands',
    description:
      'Drive block types and inline formats from your own buttons, without the default toolbar. Try each command in the live editor and copy the React source.',
  },
  'custom-composition': {
    title: 'Build your own',
    description:
      'Assemble the toolbar, slash menu and selection toolbar yourself from the individual editor parts. Try the custom composition and copy the React source.',
  },
};
