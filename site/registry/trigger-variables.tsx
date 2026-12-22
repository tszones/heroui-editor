'use client';

import { defineTrigger } from 'heroui-editor/extend';
import { Braces } from 'lucide-react';

/** Load these from your own template data. */
const names = [
  'customer.name',
  'customer.email',
  'order.number',
  'order.total',
];

/** Type `{{` to choose a variable. */
export const variables = defineTrigger({
  trigger: '{{',
  label: { en: 'Variables', 'zh-CN': '变量' },
  items: ({ query }) =>
    names
      .filter((name) => name.includes(query.toLowerCase()))
      .map((name) => ({
        title: name,
        icon: Braces,
        run: ({ insertText }) => insertText(`{{${name}}}`),
      })),
});
