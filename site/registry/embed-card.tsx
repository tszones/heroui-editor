'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const cardEmbed: BlockStyleOf<'embed'> = {
  block: 'embed',
  id: 'card',
  label: { en: 'Preview', 'zh-CN': '预览' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="m20 7.5 7 4-7 4Z" />
      <path d="M2 21h42M7 24.75h20" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
};
