export type DiffBlockType =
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
  blockType?: DiffBlockType;
}

export type DiffEdit =
  | { type: 'insert'; afterText: string; text: string }
  | { type: 'delete'; targetText: string }
  | { type: 'replace'; targetText: string; text: string }
  | {
      type: 'insertBlock';
      afterText?: string;
      text: string;
      blockType: DiffBlockType;
    }
  | { type: 'deleteBlock'; targetText: string }
  | {
      type: 'replaceBlock';
      targetText: string;
      text: string;
      blockType?: DiffBlockType;
    };

export interface TextDiffInput {
  oldText: string;
  newText: string;
  scope?: SuggestionScope;
  blockType?: DiffBlockType;
  id?: string;
}

export interface EditsDiffInput {
  edits: DiffEdit[];
  idPrefix?: string;
}

export type DiffInput = TextDiffInput | EditsDiffInput;

export const diffBlockTypes: readonly DiffBlockType[] = [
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

export function readDiffBlockType(value: unknown): DiffBlockType {
  return diffBlockTypes.includes(value as DiffBlockType)
    ? (value as DiffBlockType)
    : 'paragraph';
}
