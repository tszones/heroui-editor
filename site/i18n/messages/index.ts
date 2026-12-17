import type { Locale } from '../config.ts';
import { en } from './en/index.ts';
import { zhCN } from './zh-CN/index.ts';

export type Messages = typeof en;

export const messages: Record<Locale, Messages> = {
  en,
  'zh-CN': zhCN,
};
