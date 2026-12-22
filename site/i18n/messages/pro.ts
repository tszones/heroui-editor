import type { Locale } from '../config.ts';
import { pro as en } from './en/pro.ts';
import { pro as zh } from './zh-CN/pro.ts';

/** Kept out of `messages`: this copy travels with its page, not every page. */
export const proMessages: Record<Locale, typeof en> = { en, 'zh-CN': zh };
