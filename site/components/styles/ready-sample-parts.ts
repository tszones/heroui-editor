import type { ReadySamples } from '../../lib/ready-blocks.ts';

export type Json = { type: string; [key: string]: unknown };

export const text = (value: string): Json => ({
  type: 'text',
  version: 1,
  text: value,
});
export const paragraph = (value = ''): Json => ({
  type: 'paragraph',
  version: 1,
  children: value ? [text(value)] : [],
});
export const heading = (tag: string, value: string): Json => ({
  type: 'heading',
  version: 1,
  tag,
  children: [text(value)],
});
export const titled = (
  type: string,
  [title, ...body]: readonly string[],
  data = {}
) => ({
  type,
  version: 1,
  ...data,
  children: [heading('h3', title), ...body.map(paragraph)],
});

const amounts: Record<string, string[][]> = {
  bar: [['120'], ['180'], ['240'], ['210'], ['310']],
  line: [
    ['40', '25'],
    ['85', '50'],
    ['130', '95'],
    ['120', '110'],
    ['190', '125'],
  ],
  pie: [['42'], ['25'], ['19'], ['14']],
};

export function chartOf(kind: string, { chart, shares }: ReadySamples): Json {
  const { title, points } = kind === 'pie' ? shares : chart;
  const rows = amounts[kind];
  return {
    type: 'chart',
    version: 1,
    kind,
    cells: [
      ['', ...chart.series.slice(0, rows[0].length)],
      ...rows.map((values, at) => [points[at], ...values]),
    ],
    children: [text(title)],
  };
}

export function laterBlock(
  id: 'block-audio' | 'block-people' | 'block-pros-cons',
  base: { version: number; look: string },
  copy: ReadySamples
): Json {
  switch (id) {
    case 'block-pros-cons':
      return {
        ...base,
        type: 'pros-cons',
        children: copy.sides.map((entry, index) =>
          titled('pros-cons-side', entry, { tone: index ? 'bad' : 'good' })
        ),
      };
    case 'block-people':
      return {
        ...base,
        type: 'people',
        children: copy.people.map((entry, index) =>
          titled('person', entry, { src: `/samples/person-${index + 1}.webp` })
        ),
      };
    case 'block-audio':
      return {
        ...base,
        type: 'audio',
        src: '/samples/garden-tune.mp3',
        children: [text(copy.audio)],
      };
  }
}
