import type { SuggestedEdit } from 'heroui-editor';
import { documentOf, heading, p } from './json-blocks.ts';

export const draftEn = documentOf(
  heading(1, 'Repair café on Saturday'),
  p(
    'We would like to kindly invite everybody to bring something that stoped working, and then we will try to repair it together with you.'
  ),
  p('Last month 31 of 44 things went home in one peace.'),
  p('Coffee is free of charge and does not cost anything.')
);

/** What a model answered to “Fix mistakes and make it shorter”. */
export const draftEditsEn: SuggestedEdit[] = [
  {
    type: 'replace',
    targetText: 'We would like to kindly invite everybody to bring',
    text: 'Bring',
  },
  { type: 'replace', targetText: 'stoped', text: 'stopped' },
  {
    type: 'replace',
    targetText: ', and then we will try to repair it together with you',
    text: ' and we will repair it together',
  },
  { type: 'replace', targetText: 'peace', text: 'piece' },
  { type: 'delete', targetText: ' of charge and does not cost anything' },
];
