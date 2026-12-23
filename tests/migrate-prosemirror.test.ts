import { describe, expect, test } from 'bun:test';
import {
  fromTiptap,
  type ProseMirrorMark,
  type ProseMirrorNode,
} from '../src/migrate.ts';
import { reload, savedText } from './migrate-helpers.ts';
import { outline } from './support/paste-outline.ts';

/** A document in the node names of prosemirror-schema-basic and the table packages. */
const schemaDocument = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Release notes' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          marks: [{ type: 'strong' }, { type: 'em' }],
          text: 'Bold italic',
        },
        { type: 'text', text: ' and ' },
        {
          type: 'text',
          marks: [
            {
              type: 'link',
              attrs: { href: 'https://example.com', title: 'Example' },
            },
          ],
          text: 'a link',
        },
        { type: 'hard_break' },
        { type: 'text', marks: [{ type: 'code' }], text: 'inline code' },
      ],
    },
    {
      type: 'bullet_list',
      content: [
        {
          type: 'list_item',
          content: [
            { type: 'paragraph', content: [{ type: 'text', text: 'First item' }] },
          ],
        },
        {
          type: 'list_item',
          content: [
            { type: 'paragraph', content: [{ type: 'text', text: 'Second item' }] },
            {
              type: 'ordered_list',
              attrs: { start: 3 },
              content: [
                {
                  type: 'list_item',
                  content: [
                    {
                      type: 'paragraph',
                      content: [{ type: 'text', text: 'Nested ordered' }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'A quote' }],
        },
      ],
    },
    {
      type: 'code_block',
      content: [{ type: 'text', text: 'const x = 1;\nconst y = 2;' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'image',
          attrs: {
            src: 'https://example.com/pic.png',
            alt: 'A photo',
            title: 'Title',
          },
        },
      ],
    },
    { type: 'horizontal_rule' },
    {
      type: 'table',
      content: [
        {
          type: 'table_row',
          content: [
            {
              type: 'table_header',
              attrs: { colspan: 1, rowspan: 1 },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Name' }] },
              ],
            },
            {
              type: 'table_header',
              attrs: { colspan: 1, rowspan: 1 },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'Value' }] },
              ],
            },
          ],
        },
        {
          type: 'table_row',
          content: [
            {
              type: 'table_cell',
              attrs: { colspan: 1, rowspan: 1, background: '#f0f0f0' },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'alpha' }] },
              ],
            },
            {
              type: 'table_cell',
              attrs: { colspan: 1, rowspan: 1 },
              content: [
                { type: 'paragraph', content: [{ type: 'text', text: 'beta' }] },
              ],
            },
          ],
        },
      ],
    },
  ],
} satisfies ProseMirrorNode;

const node = (
  type: string,
  content: ProseMirrorNode[] = [],
  attrs?: Record<string, unknown>
): ProseMirrorNode => ({ type, attrs, content });
const text = (value: string, ...marks: ProseMirrorMark[]): ProseMirrorNode => ({
  type: 'text',
  text: value,
  marks,
});
const p = (value: string) => node('paragraph', [text(value)]);

describe('a ProseMirror schema document', () => {
  test('converts with no notes and opens in the editor', () => {
    const { state, notes } = fromTiptap(schemaDocument);
    expect(notes).toEqual([]);
    expect(outline(state).split('\n')).toEqual([
      'h2: Release notes',
      'p: {b i|Bold italic} and [a link](https://example.com)⏎{code|inline code}',
      '- First item',
      '- Second item',
      '   3. Nested ordered',
      'quote: A quote',
      'code -',
      '  > const x = 1;',
      '  > const y = 2;',
      'image: A photo <https://example.com/pic.png>',
      'hr',
      'table',
      '  | {th} Name | {th} Value |',
      '  | {background #f0f0f0} {style color: black;|alpha} | beta |',
    ]);
    expect(savedText(reload(state))).toEqual(savedText(state));
  });

  test('takes the object, its JSON string and a bare content array', () => {
    const fromObject = fromTiptap(schemaDocument);
    const fromString = fromTiptap(JSON.stringify(schemaDocument));
    const fromContent = fromTiptap(schemaDocument.content);
    expect(fromString.state).toEqual(fromObject.state);
    expect(fromContent.state).toEqual(fromObject.state);
  });

  test('reads the snake_case names of the basic, list and table schemas', () => {
    const { state } = fromTiptap(
      node('doc', [
        node('bullet_list', [
          node('list_item', [p('one')]),
          node('list_item', [p('two')]),
        ]),
        node('ordered_list', [node('list_item', [p('three')])], { start: 3 }),
        node('code_block', [text('const a = 1;')], { language: 'javascript' }),
        node('horizontal_rule'),
      ])
    );
    expect(outline(state)).toBe(
      [
        '- one',
        '- two',
        '3. three',
        'code javascript',
        '  > const a = 1;',
        'hr',
      ].join('\n')
    );
  });
});

describe('what changes or goes', () => {
  test('drops marks the editor does not have and keeps the text', () => {
    const { state, notes } = fromTiptap(
      node('doc', [
        node('paragraph', [
          text('has a comment', { type: 'comment', attrs: { id: 'c1' } }),
          text(' and a mark', { type: 'customMark' }),
        ]),
      ])
    );
    expect(outline(state)).toBe('p: has a comment and a mark');
    expect(notes.map((note) => `${note.feature} ${note.result}`)).toEqual([
      'text-format removed',
      'text-format removed',
    ]);
  });

  test('keeps an absolute image, reports its size and drops a relative address', () => {
    const { state, notes } = fromTiptap(
      node('doc', [
        node('paragraph', [
          node('image', [], {
            src: 'https://example.com/pic.png',
            alt: 'A photo',
            width: 640,
            height: 480,
          }),
          node('image', [], { src: 'uploads/local.png', alt: 'Relative' }),
        ]),
      ])
    );
    expect(outline(state)).toBe('image: A photo <https://example.com/pic.png>');
    expect(notes.map((note) => `${note.feature} ${note.result}`)).toEqual([
      'media-layout removed',
      'image removed',
    ]);
  });

  test('rewrites an image address with resolveUrl', () => {
    const { state, notes } = fromTiptap(
      node('doc', [
        node('paragraph', [
          node('image', [], { src: 'uploads/pic.png', alt: 'Relative' }),
        ]),
      ]),
      {
        resolveUrl(url, kind) {
          if (kind === 'image' && url.startsWith('uploads/'))
            return 'https://cdn.example.com/' + url;
        },
      }
    );
    expect(outline(state)).toBe(
      'image: Relative <https://cdn.example.com/uploads/pic.png>'
    );
    expect(notes).toEqual([]);
  });

  test('keeps table headers, shading and widths, and clips a cell past the edge', () => {
    const result = fromTiptap(
      node('doc', [
        node('table', [
          node('table_row', [
            node('table_header', [p('Name')], { colwidth: [90, 60] }),
          ]),
          node('table_row', [
            node('table_cell', [p('alpha')], {
              backgroundColor: '#ffeeaa',
              rowspan: 2,
            }),
            node('table_cell', [p('beta')]),
          ]),
        ]),
      ])
    );
    expect(outline(result.state)).toBe(
      [
        'table {widths 90 60}',
        '  | {th} Name |  |',
        '  | {background #ffeeaa} {style color: black;|alpha} | beta |',
      ].join('\n')
    );
    expect(result.notes.map((note) => `${note.feature} ${note.result}`)).toEqual(
      ['table-layout changed']
    );
  });

  test('keeps the content of a custom frame and reports it', () => {
    const { state, notes } = fromTiptap(
      node('doc', [node('banner', [p('Notice')], { size: 'big' })])
    );
    expect(outline(state)).toBe('p: Notice');
    expect(notes).toMatchObject([
      {
        feature: 'block-format',
        result: 'removed',
        value: { type: 'banner', attrs: { size: 'big' } },
        at: ['content[0]'],
      },
    ]);
  });

  test('drops a node without content unless convertEmbed answers', () => {
    const doc = node('doc', [
      node('chart', [], { kind: 'bar' }),
      node('ticket', [p('Inside')], { id: 4 }),
    ]);
    const plain = fromTiptap(doc);
    expect(outline(plain.state)).toBe('p: Inside');
    expect(plain.notes.map((note) => `${note.feature} ${note.result}`)).toEqual([
      'embed removed',
      'block-format removed',
    ]);

    const answered = fromTiptap(doc, {
      convertEmbed(name, value) {
        if (name === 'chart') return `[chart: ${(value as { kind: string }).kind}]`;
      },
    });
    expect(outline(answered.state)).toBe('p: [chart: bar]\np: Inside');
    expect(answered.notes.map((note) => `${note.feature} ${note.result}`)).toEqual(
      ['block-format removed']
    );
  });
});
