'use client';

import { type BlockStyleOf, BlockStylePreview, imageBox } from 'heroui-editor';

/** Beside the text, which flows around it. Full width on a phone. */
export const sideImage: BlockStyleOf<'image'> = {
  block: 'image',
  id: 'side',
  label: { en: 'Beside text', 'zh-CN': '文字环绕' },
  preview: (
    <BlockStylePreview>
      <rect x="25" y="3" width="18" height="15" rx="3" />
      <path d="m26 16 5-4.5 3 2.5 3-3 5 5" />
      <path d="M3 5h16M3 11h16M3 17h16M3 23h40" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  // Without `z-1` the paragraphs beside the image would catch its clicks.
  className: `${imageBox} sm:z-1 sm:float-end sm:clear-both sm:ms-6! sm:me-0! sm:mt-1! sm:mb-3! sm:w-2/5`,
};
