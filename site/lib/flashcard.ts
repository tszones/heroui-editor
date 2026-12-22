import { $getRoot, type LexicalEditor } from 'lexical';

type FlashcardSide = 'Front' | 'Back';
export type FlashcardEditors = Record<FlashcardSide, LexicalEditor | null>;

/** Keep incomplete cards editable and focus the first side that needs content. */
export function validateFlashcard(
  editors: FlashcardEditors
): FlashcardSide | null {
  for (const side of ['Front', 'Back'] as const) {
    const editor = editors[side];
    if (!editor?.read(() => $getRoot().getTextContent().trim())) {
      editor?.focus();
      return side;
    }
  }
  return null;
}
