'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look: a line beside the text. */
export const lineQuote: BlockStyleOf<'quote'> = {
  block: 'quote',
  id: 'line',
  label: { en: 'Line', 'zh-CN': '竖线' },
  preview: (
    <BlockStylePreview>
      <path d="M5 5v20" strokeWidth="2.5" />
      <path d="M13 9h28M13 15h28M13 21h16" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
