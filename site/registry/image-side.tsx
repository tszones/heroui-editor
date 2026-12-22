'use client';

import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useLocalizedText,
} from 'heroui-editor';

const words = { caption: { en: 'Caption', 'zh-CN': '图片说明' } };

function Footer({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  return (
    <BlockCaption
      blockKey={blockKey}
      label={text(words.caption)}
      className="-ms-1.5 text-sm text-muted"
    />
  );
}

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
  className:
    'flex flex-col sm:float-end sm:clear-both sm:ms-6 sm:mt-1! sm:mb-3! sm:w-2/5 [&>[data-block-foot]]:order-last [&>[data-block-foot]]:pt-1 [&_img]:w-full',
  Footer,
};
