/** What the tags of saved HTML were in Draft.js. */
export const inlineStyles: Record<string, string> = {
  b: 'BOLD',
  strong: 'BOLD',
  i: 'ITALIC',
  em: 'ITALIC',
  u: 'UNDERLINE',
  ins: 'UNDERLINE',
  s: 'STRIKETHROUGH',
  del: 'STRIKETHROUGH',
  strike: 'STRIKETHROUGH',
  code: 'CODE',
  sup: 'SUPERSCRIPT',
  sub: 'SUBSCRIPT',
  mark: 'HIGHLIGHT',
};
export const cssStyles: Record<string, string> = {
  color: 'color',
  'background-color': 'bgcolor',
  'font-size': 'fontsize',
  'font-family': 'fontfamily',
};
export const blockTypes: Record<string, string> = {
  p: 'unstyled',
  div: 'unstyled',
  figure: 'unstyled',
  figcaption: 'unstyled',
  h1: 'header-one',
  h2: 'header-two',
  h3: 'header-three',
  h4: 'header-four',
  h5: 'header-five',
  h6: 'header-six',
  blockquote: 'blockquote',
  pre: 'code-block',
  li: 'unordered-list-item',
};
