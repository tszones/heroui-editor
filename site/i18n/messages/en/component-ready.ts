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
    'contents-list': 'Table of contents',
    'contents-numbers': 'Table of contents, numbered',
    'contents-row': 'Table of contents in a row',
    'steps-line': 'Steps, connected',
    'steps-divided': 'Steps, large numbers',
    'steps-check': 'Steps to tick off',
    'timeline-line': 'Timeline',
    'timeline-side': 'Timeline, dates on the side',
    'timeline-across': 'Timeline, sideways',
    'faq-fold': 'Questions that fold',
    'faq-columns': 'Questions beside answers',
    'faq-cards': 'Question cards',
    'gallery-grid': 'Pictures in a grid',
    'gallery-slide': 'Pictures one by one',
    'gallery-compare': 'Before and after',
    'chart-bar': 'Bar chart',
    'chart-line': 'Line chart',
    'chart-pie': 'Donut chart',
    'stats-row': 'Numbers side by side',
    'stats-cards': 'Number cards',
    'stats-list': 'Numbers, one per line',
    'pros-cons-columns': 'Pros and cons',
    'pros-cons-cards': 'Pros and cons, colored',
    'pros-cons-rows': 'Pros and cons, stacked',
    'people-cards': 'People',
    'people-rows': 'People, one per line',
    'people-byline': 'People, small',
    'audio-line': 'Audio in one line',
    'audio-card': 'Audio with speed',
  } satisfies Record<ReadyCardId, string>,
  samples: {
    buttons: ['Reserve a place', 'See the plan', 'Ask a question'],
    steps,
    dates,
    questions,
    pictures: ['Morning over the fields', 'Late October', 'After the dinner'],
    compared: ['January', 'June'],
    chart: {
      title: 'Visitors each month',
      series: ['This year', 'Last year'],
      points: ['May', 'June', 'July', 'Aug', 'Sept'],
    },
    shares: {
      title: 'What grows in the beds',
      points: ['Vegetables', 'Herbs', 'Flowers', 'Berries'],
    },
    numbers: [
      ['1,284', 'Visitors this year'],
      ['40', 'Beds'],
      ['98%', 'Want to come again'],
    ],
    sides: [
      ['Pros', 'You eat what you grow', 'New neighbours every week'],
      ['Cons', 'Muddy shoes', 'Beds need water in the holidays'],
    ],
    people: [
      ['Ida Holm', 'Looks after the greenhouse'],
      ['Ben Osei', 'Plans the beds and orders seeds'],
      ['Ruth Lindqvist', 'Cooks for everyone on Saturday'],
    ],
    audio: 'A morning in the greenhouse',
    title: 'Garden day at the harbour',
    intro:
      'Every Saturday we plant, water and eat together. Come for an hour or stay all day.',
    stepsTitle: 'Your first morning',
    datesTitle: 'How it started',
    questionsTitle: 'Before you come',
    numbersTitle: 'The season in numbers',
    picturesTitle: 'Winter and summer',
    sidesTitle: 'Is a bed for you?',
    peopleTitle: 'Who you will meet',
  } as ReadySamples,
};
