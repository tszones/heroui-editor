import type { ReadyBlockId, ReadySamples } from '../../lib/ready-blocks.ts';

type Json = { type: string; [key: string]: unknown };

const text = (value: string): Json => ({
  type: 'text',
  version: 1,
  text: value,
});
const paragraph = (value = ''): Json => ({
  type: 'paragraph',
  version: 1,
  children: value ? [text(value)] : [],
});
const heading = (tag: string, value: string): Json => ({
  type: 'heading',
  version: 1,
  tag,
  children: [text(value)],
});
const titled = (type: string, [title, body]: readonly string[], data = {}) => ({
  type,
  version: 1,
  ...data,
  children: [heading('h3', title), paragraph(body)],
});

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
  }
}

const state = (children: Json[]) =>
  JSON.stringify({ root: { type: 'root', version: 1, children } });

export const readySample = (
  id: ReadyBlockId,
  look: string,
  copy: ReadySamples
) => state([block(id, look, copy), paragraph()]);

/** One text that needs all of the blocks. */
export const readyArticle = (copy: ReadySamples) =>
  state([
    heading('h1', copy.title),
    paragraph(copy.intro),
    block('block-buttons', 'start', copy),
    heading('h2', copy.stepsTitle),
    block('block-steps', 'line', copy),
    heading('h2', copy.datesTitle),
    block('block-timeline', 'across', copy),
    heading('h2', copy.questionsTitle),
    block('block-faq', 'columns', copy),
    paragraph(),
  ]);
