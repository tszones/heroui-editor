/**
 * Complete blocks to copy, one file each. A block has several looks, and the
 * writer switches between them in the text.
 */
export const readyBlocks = [
  {
    id: 'block-buttons',
    name: 'buttons',
    title: 'Buttons',
    description: 'One or more buttons that open a link.',
    looks: ['start', 'center', 'fill'],
  },
  {
    id: 'block-contents',
    name: 'contents',
    title: 'Table of contents',
    description: 'The headings of the document as links. It writes itself.',
    looks: ['list', 'numbers', 'row'],
  },
  {
    id: 'block-steps',
    name: 'steps',
    title: 'Steps',
    description: 'Numbered steps with a title and any content below it.',
    looks: ['line', 'divided', 'check'],
  },
  {
    id: 'block-timeline',
    name: 'timeline',
    title: 'Timeline',
    description: 'Dates with a title and any content: history or changelog.',
    looks: ['line', 'side', 'across'],
  },
  {
    id: 'block-faq',
    name: 'faq',
    title: 'Questions and answers',
    description: 'Questions whose answers readers can open one by one.',
    looks: ['fold', 'columns', 'cards'],
  },
  {
    id: 'block-gallery',
    name: 'gallery',
    title: 'Pictures',
    description: 'Pictures in a grid, one by one, or before and after.',
    looks: ['grid', 'slide', 'compare'],
  },
  {
    id: 'block-chart',
    name: 'chart',
    title: 'Chart',
    description: 'Bars, lines or shares, with the numbers in a small table.',
    looks: ['bar', 'line', 'pie'],
  },
  {
    id: 'block-stats',
    name: 'stats',
    title: 'Numbers',
    description: 'Large numbers, each with a line that says what it counts.',
    looks: ['row', 'cards', 'list'],
  },
  {
    id: 'block-pros-cons',
    name: 'prosCons',
    title: 'Pros and cons',
    description: 'What speaks for something and against it, point by point.',
    looks: ['columns', 'cards', 'rows'],
  },
  {
    id: 'block-people',
    name: 'people',
    title: 'People',
    description: 'Names with a picture and a few words: a team or authors.',
    looks: ['cards', 'rows', 'byline'],
  },
  {
    id: 'block-audio',
    name: 'audio',
    title: 'Audio',
    description: 'Plays a file from an address, with speed and skipping.',
    looks: ['line', 'card'],
  },
] as const;

/** Other files a block is made of. They are installed with it. */
export const readyParts: {
  readonly [id: string]: readonly ('audio-player' | 'chart-drawing')[];
} = {
  'block-audio': ['audio-player'],
  'block-chart': ['chart-drawing'],
};

type ReadyBlock = (typeof readyBlocks)[number];
export type ReadyBlockId = ReadyBlock['id'];
type CardOf<Block> = Block extends {
  id: `block-${infer Name}`;
  looks: readonly (infer Look extends string)[];
}
  ? `${Name}-${Look}`
  : never;
/** One look of one block, for example `steps-divided`. */
export type ReadyCardId = CardOf<ReadyBlock>;

export const readyCards = readyBlocks.flatMap(({ id, looks }) =>
  looks.map((look) => ({
    id: `${id.slice('block-'.length)}-${look}` as ReadyCardId,
    block: id as ReadyBlockId,
    look: look as string,
  }))
);

/** What to write after installing a block. */
export function readyUsage(id: ReadyBlockId): string {
  const { name } = readyBlocks.find((block) => block.id === id) ?? { name: '' };
  return `import { Editor } from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
import { ${name} } from '@/components/editor/${id}';

const extensions = [${name}];

<Editor extensions={extensions} />
<DocumentReader document={content} extensions={extensions} />`;
}

type Rows = string[][];
/** The words inside the samples. */
export type ReadySamples = {
  buttons: string[];
  /** Title and text. */
  steps: Rows;
  /** Date, title and text. */
  dates: Rows;
  /** Question and answer. */
  questions: Rows;
  /** Captions of three pictures, then of the same place twice. */
  pictures: string[];
  compared: string[];
  /** What the chart shows, and its names. */
  chart: { title: string; series: string[]; points: string[] };
  shares: { title: string; points: string[] };
  /** Number and what it counts. */
  numbers: Rows;
  /** Heading of each side, then its points. */
  sides: Rows;
  /** Name and what they do. */
  people: Rows;
  /** Title of the recording. */
  audio: string;
  title: string;
  intro: string;
  stepsTitle: string;
  datesTitle: string;
  questionsTitle: string;
  numbersTitle: string;
  picturesTitle: string;
  sidesTitle: string;
  peopleTitle: string;
};
