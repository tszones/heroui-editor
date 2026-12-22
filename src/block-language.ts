'use client';

import { createContext } from 'react';

/** `lang` of a `DocumentReader`. Unset in the editor, which has a locale. */
export const BlockLanguage = createContext<string | undefined>(undefined);
