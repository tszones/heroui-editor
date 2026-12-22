/** Blocks a suggestion can create. */
export type SuggestedBlockType =
  | 'paragraph'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'quote'
  | 'bullet'
  | 'number'
  | 'check';
export type SuggestionChange = 'insert' | 'delete' | 'replace';
export type SuggestionScope = 'text' | 'block';
export type SuggestionStatus = 'pending' | 'accepted' | 'rejected';

/** A live summary of pending markers; resolved suggestions are materialized. */
export interface SuggestionSummary {
  id: string;
  change: SuggestionChange;
  scope: SuggestionScope;
  status: SuggestionStatus;
  oldText: string;
  newText: string;
  blockType?: SuggestedBlockType;
}

/**
 * One proposed change. Texts are matched exactly; the first match counts.
 * `delete` and `replace` change words, the `Block` types whole paragraphs.
 */
export type SuggestedEdit = {
  /** Names the suggestion for `acceptSuggestion` and `rejectSuggestion`. */
  id?: string;
} & (
  | { type: 'insert'; afterText: string; text: string }
  | { type: 'delete'; targetText: string }
  | { type: 'replace'; targetText: string; text: string }
  | {
      type: 'insertBlock';
      /** Block to put it after. Defaults to the end of the document. */
      afterText?: string;
      text: string;
      blockType: SuggestedBlockType;
    }
  | { type: 'deleteBlock'; targetText: string }
  | {
      type: 'replaceBlock';
      targetText: string;
      text: string;
      blockType?: SuggestedBlockType;
    }
);

export const suggestedBlockTypes: readonly SuggestedBlockType[] = [
  'paragraph',
  'h1',
  'h2',
  'h3',
  'h4',
  'quote',
  'bullet',
  'number',
  'check',
];

export function readSuggestedBlockType(value: unknown): SuggestedBlockType {
  return suggestedBlockTypes.includes(value as SuggestedBlockType)
    ? (value as SuggestedBlockType)
    : 'paragraph';
}
