import type { SerializedEditorState, SerializedLexicalNode } from 'lexical';

const words = [
  'Harbor',
  'Pending review',
  'Mina Okafor',
  '2,340.50',
  '2026-04-17',
  'Ready',
];

/** What a cell of an ordinary price or task list says. */
const wordsAt = (row: number, column: number) =>
  row === 0
    ? `Column ${column + 1}`
    : `${words[(row * 7 + column) % words.length]} ${row}`;

const block = (
  type: string,
  children: SerializedLexicalNode[],
  more: object = {}
) => ({
  type,
  version: 1,
  children,
  direction: null,
  format: '',
  indent: 0,
  ...more,
});

const paragraph = (text: string) =>
  block('paragraph', [
    {
      type: 'text',
      version: 1,
      text,
      format: 0,
      mode: 'normal',
      style: '',
      detail: 0,
    } as SerializedLexicalNode,
  ]);

const list = <Item>(length: number, make: (index: number) => Item) =>
  Array.from({ length }, (_, index) => make(index));

const documentOf = (children: SerializedLexicalNode[]) =>
  ({ root: block('root', children) }) as SerializedEditorState;

/** A table between two paragraphs, with a header row. */
export const tableDocument = ([rows, columns]: [number, number]) =>
  documentOf([
    paragraph('Before'),
    block(
      'table',
      list(rows, (row) =>
        block(
          'tablerow',
          list(columns, (column) =>
            block('tablecell', [paragraph(wordsAt(row, column))], {
              headerState: row === 0 ? 1 : 0,
              colSpan: 1,
              rowSpan: 1,
            })
          )
        )
      )
    ),
    paragraph('After'),
  ]);

/** The same words without a table: a paragraph for every row. */
export const textDocument = ([rows, columns]: [number, number]) =>
  documentOf(
    list(rows, (row) =>
      paragraph(list(columns, (column) => wordsAt(row, column)).join(' '))
    )
  );
