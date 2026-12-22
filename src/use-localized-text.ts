'use client';

import { useLocale } from '@heroui/react';
import { useCallback, useContext } from 'react';
import { BlockLanguage } from './block-language.ts';
import { type LocalizedText, localizedText } from './localized-text.ts';

/** Picks a text for the current language, such as `{ en, 'zh-CN' }`. */
export function useLocalizedText(): (text: LocalizedText) => string {
  const { locale } = useLocale();
  const language = useContext(BlockLanguage) || locale;
  return useCallback((text) => localizedText(text, language), [language]);
}
