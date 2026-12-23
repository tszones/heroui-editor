import type { DraftBlock, DraftDocument } from 'heroui-editor/migrate';
import type { SampleText } from './samples.ts';

/** The start and the length of a part of the text. */
const span = (text: string, part: string) => ({
  offset: [...text.slice(0, text.indexOf(part))].length,
  length: [...part].length,
});

export function draftSample(t: SampleText): DraftDocument {
  const intro = `${t.intro}${t.marked} @${t.person}`;
  const block = (
    type: string,
    text: string,
    rest: Partial<DraftBlock> = {}
  ): DraftBlock => ({ type, text, depth: 0, ...rest });
  const atomic = (key: number) =>
    block('atomic', ' ', { entityRanges: [{ offset: 0, length: 1, key }] });
  return {
    blocks: [
      block('header-two', t.title),
      block('unstyled', intro, {
        inlineStyleRanges: [
          { ...span(intro, t.marked), style: 'BOLD' },
          { ...span(intro, t.marked), style: 'bgcolor-khaki' },
        ],
        entityRanges: [{ ...span(intro, '@' + t.person), key: 0 }],
      }),
      block('unordered-list-item', t.done),
      block('unordered-list-item', t.nested, { depth: 1 }),
      block('checkable-list-item', t.open, { data: { checked: false } }),
      block('blockquote', t.tip),
      block('code-block', 'const total = 3;'),
      atomic(1),
      atomic(2),
      atomic(3),
    ],
    entityMap: {
      0: {
        type: 'MENTION',
        mutability: 'IMMUTABLE',
        data: { text: '@' + t.person, value: t.person, url: '/people/7' },
      },
      1: {
        type: 'TOKEN',
        mutability: 'IMMUTABLE',
        data: { content: 'e=mc^2' },
      },
      2: {
        type: 'IMAGE',
        mutability: 'MUTABLE',
        data: { src: '/og-image.png', width: '320px', height: 'auto' },
      },
      3: { type: 'POLL', mutability: 'IMMUTABLE', data: { id: 42 } },
    },
  };
}
