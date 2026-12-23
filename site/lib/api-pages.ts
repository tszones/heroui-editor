/** Which example files make up each page, in reading order. */
export const apiPages = {
  'api-editor': [
    'editor',
    'window',
    'languages',
    'save-state',
    'block-editor',
    'composer',
  ],
  'api-content': ['content', 'migrate', 'docx'],
  'api-text': ['text'],
  'api-blocks': ['blocks', 'list-numbering', 'tables', 'block-selection'],
  'api-media': ['images', 'files'],
  'api-extend': ['extend', 'inline', 'contents', 'block-items', 'block-tools'],
  'api-block-styles': ['block-styles', 'block-parts'],
  'api-toolbars': ['toolbars', 'toolbar-row', 'menus', 'trigger-menus'],
  'api-review': ['review'],
  'api-reader': ['reader'],
  'api-nodes': ['nodes', 'review-nodes', 'lexical', 'lexical-nodes'],
} as const;

export type ApiPage = keyof typeof apiPages;
export const apiPageNames = Object.keys(apiPages) as ApiPage[];
