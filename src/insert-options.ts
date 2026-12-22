import type { LexicalEditor } from 'lexical';
import { createContext } from 'react';

interface InsertOptionValues {
  emoji: boolean;
  dictation: boolean;
  embeds: boolean;
  equations: boolean;
  /** Turns pasted links into embeds. Left out when embeds are off. */
  registerEmbeds?: (editor: LexicalEditor) => () => void;
}

export const InsertOptions = createContext<InsertOptionValues>({
  emoji: true,
  dictation: false,
  embeds: false,
  equations: true,
});
