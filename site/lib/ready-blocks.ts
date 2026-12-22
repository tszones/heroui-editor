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
] as const;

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
  title: string;
  intro: string;
  stepsTitle: string;
  datesTitle: string;
  questionsTitle: string;
};
