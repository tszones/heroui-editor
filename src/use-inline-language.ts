'use client';

import { useLocale } from '@heroui/react';
import { useContext } from 'react';
import { BlockLanguage } from './block-language.ts';

export function useInlineLanguage(): string {
  const { locale } = useLocale();
  return useContext(BlockLanguage) || locale;
}
