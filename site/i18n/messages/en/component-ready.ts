import type { ReadyCardId, ReadySamples } from '../../../lib/ready-blocks.ts';

const steps = [
  ['Pick up gloves', 'They hang in the shed behind the gate.'],
  ['Find your bed', 'Your name is on the wooden sign.'],
  ['Water before you leave', 'Early in the day, close to the soil.'],
];
const dates = [
  ['March', 'The first ten beds', 'Neighbours built them in one weekend.'],
  ['June', 'Open Saturdays', 'Anyone can drop in and help.'],
  ['September', 'Harvest dinner', 'One long table and forty chairs.'],
];
const questions = [
  ['Do I need experience?', 'No. Someone shows you around on your first day.'],
  ['What if it rains?', 'We meet anyway and work in the greenhouse.'],
  ['Can children come?', 'Yes, together with an adult.'],
];

/** The blocks to copy on the components page, and the text inside them. */
export const componentReady = {
  group: 'Blocks',
  article: 'All of them in one article',
  names: {
    'buttons-start': 'Buttons',
    'buttons-center': 'Buttons, centered',
    'buttons-fill': 'Buttons, full width',
    'steps-line': 'Steps, connected',
    'steps-divided': 'Steps, large numbers',
    'steps-check': 'Steps to tick off',
    'timeline-line': 'Timeline',
    'timeline-side': 'Timeline, dates on the side',
    'timeline-across': 'Timeline, sideways',
    'faq-fold': 'Questions that fold',
    'faq-columns': 'Questions beside answers',
    'faq-cards': 'Question cards',
  } satisfies Record<ReadyCardId, string>,
  samples: {
    buttons: ['Reserve a place', 'See the plan', 'Ask a question'],
    steps,
    dates,
    questions,
    title: 'Garden day at the harbour',
    intro:
      'Every Saturday we plant, water and eat together. Come for an hour or stay all day.',
    stepsTitle: 'Your first morning',
    datesTitle: 'How it started',
    questionsTitle: 'Before you come',
  } as ReadySamples,
};
