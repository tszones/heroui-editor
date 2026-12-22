import { createContext } from 'react';

export const InsertOptions = createContext({
  emoji: true,
  dictation: false,
  embeds: false,
  equations: true,
});
