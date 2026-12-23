import type { ReadyBlockId, ReadySamples } from '../../lib/ready-blocks.ts';
import {
  chartOf,
  heading,
  type Json,
  laterBlock,
  paragraph,
  text,
  titled,
} from './ready-sample-parts.ts';

/** One block with its sample text, as the editor saves it. */
function block(id: ReadyBlockId, look: string, copy: ReadySamples): Json {
  const base = { version: 1, look };
  switch (id) {
    case 'block-buttons':
      return {
        type: 'link-buttons',
        version: 1,
        place: look,
        children: copy.buttons.map((label, index) => ({
          type: 'link-button',
          version: 1,
          href: ['/docs', '/examples', '/docs/quick-start'][index],
          look: ['main', 'quiet', 'text'][index],
          children: [text(label)],
        })),
      };
    case 'block-contents':
      return { ...base, type: 'contents' };
    case 'block-steps':
      return {
        ...base,
        type: 'steps',
        children: copy.steps.map((step, index) =>
          titled('step', step, { isDone: index === 0 })
        ),
      };
    case 'block-timeline':
      return {
        ...base,
        type: 'timeline',
        children: copy.dates.map(([date, ...entry]) =>
          titled('moment', entry, { date })
        ),
      };
    case 'block-faq':
      return {
        ...base,
        type: 'faq',
        children: copy.questions.map((entry) => titled('question', entry)),
      };
    case 'block-gallery': {
      const isPair = look === 'compare';
      const files = isPair ? ['-winter', ''] : ['', '-autumn', '-night'];
      const names = isPair ? copy.compared : copy.pictures;
      return {
        ...base,
        type: 'gallery',
        children: files.map((file, index) => ({
          type: 'gallery-picture',
          version: 1,
          src: `/samples/hills${file}.webp`,
          alt: names[index],
          children: [text(names[index])],
        })),
      };
    }
    case 'block-chart':
      return chartOf(look, copy);
    case 'block-stats':
      return {
        ...base,
        type: 'stats',
        children: copy.numbers.map((entry, index) =>
          titled('stat', entry, { trend: index === 0 ? 'up' : 'none' })
        ),
      };
    default:
      return laterBlock(id, base, copy);
  }
}

const state = (children: Json[]) =>
  JSON.stringify({ root: { type: 'root', version: 1, children } });

/** What a table of contents lists. */
const sections = (copy: ReadySamples): Json[] => [
  heading('h2', copy.stepsTitle),
  ...copy.steps.flatMap(([title, line]) => [
    heading('h3', title),
    paragraph(line),
  ]),
  heading('h2', copy.datesTitle),
  ...copy.dates.map(([, title, line]) => paragraph(`${title}. ${line}`)),
  heading('h2', copy.questionsTitle),
  ...copy.questions.flatMap(([title, line]) => [
    heading('h3', title),
    paragraph(line),
  ]),
];

export const readySample = (
  id: ReadyBlockId,
  look: string,
  copy: ReadySamples
) =>
  state([
    block(id, look, copy),
    ...(id === 'block-contents' ? sections(copy) : []),
    paragraph(),
  ]);

/** One text that needs all of the blocks. */
export const readyArticle = (copy: ReadySamples) =>
  state([
    heading('h1', copy.title),
    block('block-people', 'byline', copy),
    paragraph(copy.intro),
    block('block-buttons', 'start', copy),
    block('block-gallery', 'grid', copy),
    block('block-contents', 'list', copy),
    heading('h2', copy.stepsTitle),
    block('block-steps', 'line', copy),
    heading('h2', copy.datesTitle),
    block('block-timeline', 'across', copy),
    heading('h2', copy.numbersTitle),
    block('block-stats', 'row', copy),
    block('block-chart', 'line', copy),
    heading('h2', copy.sidesTitle),
    block('block-pros-cons', 'cards', copy),
    block('block-audio', 'line', copy),
    heading('h2', copy.picturesTitle),
    block('block-gallery', 'compare', copy),
    heading('h2', copy.peopleTitle),
    block('block-people', 'cards', copy),
    heading('h2', copy.questionsTitle),
    block('block-faq', 'columns', copy),
    paragraph(),
  ]);
