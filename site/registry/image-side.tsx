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
  // Without `z-1` the paragraphs beside the image would catch its clicks. In a
  // row of images it stands beside those, not beside the text. `:where` keeps
  // the width below the one the writer chose.
  className: `${imageBox} sm:z-1 sm:[&:where(:not([data-image-row]))]:float-end sm:[&:where(:not([data-image-row]))]:clear-both sm:[&:where(:not([data-image-row]))]:ms-6! sm:[&:where(:not([data-image-row]))]:me-0! sm:[&:where(:not([data-image-row]))]:mt-1! sm:[&:where(:not([data-image-row]))]:mb-3! sm:[&:where(:not([data-image-row]))]:w-2/5`,
};
