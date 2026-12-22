import type {
  StageDocument,
  StageDocumentId,
} from '../../../lib/component-styles.ts';

/** Sample texts on the components page. Bracketed words start out selected. */
export const componentDocuments = {
  documents: {
    hero: {
      heading: 'The spring release is [ready to ship].',
      body: [
        'Mina wrote the changelog. Leo is testing the mobile layout on a real phone, and the final copy lands on Friday.',
      ],
      checks: ['Check the shortcuts', 'Record the demo', 'Add a screenshot'],
    },
    review: {
      body: [
        'The reading room opens on Monday. We will scan [the oldest letters] first, then the maps.',
        'Visitors can book a desk by phone.',
        'Lamps, pencils and gloves are on the shelf beside the door.',
      ],
      comment: {
        on: 'opens on Monday',
        text: 'Is the date final?',
        author: 'Mina',
      },
      change: { from: 'by phone', to: 'online' },
    },
    article: {
      heading: 'A walk along the harbor',
      body: [
        'Early light makes the harbor walls look almost pink. The first boats leave before six, and the market fills up behind them.',
        'By nine the [stone steps] are warm enough to sit on. Bring bread from the corner bakery and watch the cranes turn.',
        'The ferry back runs every half hour until dark.',
      ],
    },
    phone: {
      heading: 'Packing list',
      body: [
        'Two nights, one small bag. Leave the [heavy jacket] at home.',
        'Train at 8:10, platform 4.',
      ],
    },
    wide: {
      heading: 'Notes from the workshop',
      body: [
        'Twelve people came and four of them had never written in a shared document before. The exercise took ten minutes longer than planned.',
        'Next time we start with the short example and leave the questions for the break.',
      ],
    },
  } satisfies Record<StageDocumentId, StageDocument>,
  samples: [
    {
      heading: 'Meeting notes',
      body: [
        'Send the summary to the [design team] before Friday.',
        'The room is booked until noon, and lunch is on us.',
      ],
    },
    {
      heading: 'Field guide',
      body: [
        'Early light makes the [harbor walls] look almost pink.',
        'Come back at noon and the same stone is plain grey.',
      ],
    },
    {
      heading: 'Reading list',
      body: [
        'Start with the [second chapter], then read the notes.',
        'The first one repeats what you already know.',
      ],
    },
    {
      heading: 'Recipe',
      body: [
        'Rest the dough for [forty minutes] before you roll it out.',
        'A cold kitchen needs a little longer.',
      ],
    },
  ] satisfies StageDocument[],
};
