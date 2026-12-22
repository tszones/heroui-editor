'use client';

import { type BlockStyleOf, BlockStylePreview } from 'heroui-editor';

/** The built-in look. */
export const lineDivider: BlockStyleOf<'divider'> = {
  block: 'divider',
  id: 'line',
  label: { en: 'Line', 'zh-CN': '细线' },
  preview: (
    <BlockStylePreview>
      <path d="M4 15h38" />
      <path d="M4 5h30M4 25h24" strokeOpacity=".3" />
    </BlockStylePreview>
  ),
};
