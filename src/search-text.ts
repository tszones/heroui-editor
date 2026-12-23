import { spellHangul } from './hangul.ts';

const marks = /[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670]/g;

/** Text to compare in a search: `titulo` finds `Título`, whatever the case. */
export const searchText = (text: string): string =>
  spellHangul(text.normalize('NFD').replace(marks, '').toLowerCase());
