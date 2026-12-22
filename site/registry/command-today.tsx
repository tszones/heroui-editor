'use client';

import { defineCommand } from 'heroui-editor/extend';
import { CalendarDays } from 'lucide-react';

const format = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });

/** In the menus, in the toolbar and on Ctrl+Shift+L. */
export const today = defineCommand({
  id: 'today',
  label: { en: 'Today', 'zh-CN': '今天' },
  icon: CalendarDays,
  keywords: ['date', '日期'],
  shortcut: 'Mod+Shift+L',
  places: ['menu', 'toolbar'],
  run: ({ insertText }) => insertText(format.format(new Date())),
});
