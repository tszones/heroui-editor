import { first } from './first-texts.ts';

export interface DiffMessages {
  panelTitle: string;
  pending: string;
  accept: string;
  reject: string;
  acceptAll: string;
  rejectAll: string;
  empty: string;
  insert: string;
  delete: string;
  replace: string;
  old: string;
  next: string;
  suggest: string;
  suggestLabel: string;
}

export const diffMessages: DiffMessages = {
  panelTitle: 'Suggested changes',
  pending: 'pending',
  accept: 'Accept',
  reject: 'Reject',
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  empty: 'No pending suggestions.',
  insert: 'Insertion',
  delete: 'Deletion',
  replace: 'Replacement',
  old: 'Old',
  next: 'New',
  suggest: 'Suggest edit',
  ...first.suggestions,
};
