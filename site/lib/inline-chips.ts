/**
 * Small things that stand in a sentence, to copy into a project. Each has three
 * looks, and the writer switches between them in the text.
 */
export const inlineChips = [
  {
    id: 'inline-status',
    name: 'status',
    title: 'Status',
    description: 'A status in a sentence, with names and colors of your own.',
    looks: ['tag', 'dot', 'icon'],
  },
  {
    id: 'inline-date',
    name: 'date',
    title: 'Date',
    description:
      'A date in a sentence: today, Friday, or how many days are left.',
    looks: ['day', 'full', 'due'],
  },
  {
    id: 'inline-progress',
    name: 'progress',
    title: 'Progress',
    description: 'How far something is, to drag or press in the sentence.',
    looks: ['bar', 'ring', 'steps'],
  },
  {
    id: 'inline-rating',
    name: 'rating',
    title: 'Rating',
    description: 'One to five stars in a sentence, or a number or a face.',
    looks: ['stars', 'number', 'face'],
  },
] as const;

/** Other files they are made of. They are installed with them. */
export const inlineParts: {
  readonly [id: string]: readonly (
    | 'inline-panel'
    | 'inline-statuses'
    | 'inline-colors'
    | 'inline-date-words'
  )[];
} = {
  'inline-status': ['inline-statuses', 'inline-colors', 'inline-panel'],
  'inline-date': ['inline-date-words', 'inline-panel'],
  'inline-progress': ['inline-panel'],
  'inline-rating': ['inline-panel'],
};

type InlineChip = (typeof inlineChips)[number];
export type InlineChipId = InlineChip['id'];
type CardOf<Chip> = Chip extends {
  id: `inline-${infer Name}`;
  looks: readonly (infer Look extends string)[];
}
  ? `${Name}-${Look}`
  : never;
/** One look of one of them, for example `status-dot`. */
export type InlineCardId = CardOf<InlineChip>;

export const inlineCards = inlineChips.flatMap(({ id, looks }) =>
  looks.map((look) => ({
    id: `${id.slice('inline-'.length)}-${look}` as InlineCardId,
    chip: id as InlineChipId,
    look: look as string,
  }))
);

/** What to write after installing one. */
export function inlineUsage(id: InlineChipId): string {
  const { name } = inlineChips.find((chip) => chip.id === id) ?? { name: '' };
  return `import { Editor } from 'heroui-editor';
import { DocumentReader } from 'heroui-editor/reader';
import { ${name} } from '@/components/editor/${id}';

const extensions = [${name}];

<Editor extensions={extensions} />
<DocumentReader document={content} extensions={extensions} />`;
}

/** The words around them in the samples. */
export type InlineSamples = {
  /** Three things with a status. */
  tasks: string[];
  /** What happens on three days. */
  days: string[];
  /** Three parts of the work. */
  parts: string[];
  /** Three things to rate. */
  places: string[];
  title: string;
  /** Before the date, the progress and the rating. */
  due: string;
  done: string;
  score: string;
  /** Headings of the table. */
  columns: string[];
};
