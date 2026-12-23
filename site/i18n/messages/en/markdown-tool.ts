export const markdownTool = {
  title: 'Word to Markdown',
  pageTitle: 'Word to Markdown converter: paste from Word or Google Docs',
  metaDescription:
    'Paste from Word, Google Docs, Notion or a web page and copy clean Markdown or HTML. Keeps nested lists, tables and code. Free, nothing is uploaded.',
  lead: 'Paste from Word, Google Docs, Notion or a web page, and copy clean Markdown. Your text stays in this browser.',
  document: 'Document',
  placeholder: 'Paste here',
  openFile: 'Open file',
  clear: 'Clear',
  result: 'Result',
  format: 'Format',
  example: 'Try an example',
  download: 'Download',
  downloadFailed: 'Download failed',
  headings: 'Headings start at',
  asPasted: 'As pasted',
  tables: 'Tables',
  pictures: 'Pictures',
  keep: 'Keep',
  leaveOut: 'Leave out',
  pictureFiles:
    'Pictures inside the document: {count}. Download saves them too.',
  isHtml: 'This is HTML source code.',
  convertHtml: 'Convert it',
  problems: {
    word: 'Word files cannot be opened here yet. Open the file in Word, copy everything and paste it.',
    format: 'Choose a Markdown, HTML or text file.',
  },
  keptTitle: 'What comes through',
  kept: [
    ['Headings, bold, italic, strikethrough, links', 'Kept'],
    [
      'Nested lists, numbered lists, checklists',
      'Kept. Letters and Roman numerals become numbers.',
    ],
    [
      'Tables',
      'Kept. For merged cells, or lists and code inside cells, set Tables to HTML.',
    ],
    ['Code blocks', 'Kept, with the language when the source names it'],
    [
      'Underline, highlight, superscript, subscript',
      'Written as HTML tags, which GitHub shows',
    ],
    [
      'Pictures',
      'Pictures from the web keep their address. Pictures from Word become files.',
    ],
    ['Colors, fonts, alignment', 'Removed'],
  ],
  madeWith: 'Made with',
  sample: `# Release plan

Ship the **new editor** on Friday. Read the [notes](https://heroui-editor.tszones.com/docs/introduction) first.

1. Check the build
    - Run the tests
    - Try it on a phone
2. Tell the team

| Task | Owner |
| --- | --- |
| Screenshots | Ada |
| Changelog | Sam |

\`\`\`bash
bun run build
\`\`\``,
};
