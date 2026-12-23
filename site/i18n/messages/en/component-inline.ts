import type { InlineCardId, InlineSamples } from '../../../lib/inline-chips.ts';

/** What stands in a sentence on the components page, and the words around it. */
export const componentInline = {
  group: 'In a sentence',
  article: 'All of them in one plan',
  names: {
    'status-tag': 'Status label',
    'status-dot': 'Status with a dot',
    'status-icon': 'Status icon',
    'date-day': 'Date',
    'date-full': 'Date, written out',
    'date-due': 'Days left',
    'progress-bar': 'Progress bar',
    'progress-ring': 'Progress ring',
    'progress-steps': 'Progress in five steps',
    'rating-stars': 'Stars',
    'rating-number': 'Rating as a number',
    'rating-face': 'Rating as a face',
  } satisfies Record<InlineCardId, string>,
  samples: {
    tasks: ['Sign-in page', 'Payments', 'Search'],
    days: ['Send the invitations', 'Call the printer', 'Open the doors'],
    parts: ['Design', 'Texts', 'Translation'],
    places: ['Harbour kitchen', 'Corner bakery', 'Station café'],
    title: 'Spring release',
    due: 'Goes out:',
    done: 'and so far',
    score: 'First testers say',
    columns: ['Part', 'Status', 'Date', 'Progress'],
  } as InlineSamples,
};
