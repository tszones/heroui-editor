import type { Locale } from '../config.ts';
import { legal as en } from './en/legal.ts';
import { legal as zhCN } from './zh-CN/legal.ts';

/** Only the legal pages read these, so they stay out of every other page. */
export const legalMessages: Record<Locale, typeof en> = {
  en,
  'zh-CN': zhCN,
};
