'use client';

import { Button } from '@heroui/react';
import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  imageBox,
  useBlockImage,
  useEditorEditable,
  useImageLightbox,
  useLocalizedText,
} from 'heroui-editor';
import { Maximize2 } from 'lucide-react';

const words = {
  enlarge: { en: 'Enlarge image', 'zh-CN': '放大图片' },
};

/**
 * Shows the image large from its top corner while you write. A picture that is
 * only read opens where it is clicked, unless the click follows its link.
 */
function Footer({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const image = useBlockImage(blockKey);
  const editable = useEditorEditable();
  const { open, element } = useImageLightbox();
  if (!image || !(editable || image.link)) return null;
  return (
    <>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={text(words.enlarge)}
        className="absolute end-2 top-2 size-8 min-w-8 rounded-lg bg-overlay text-overlay-foreground opacity-0 shadow-overlay in-[figure:is(:hover,:focus-within,:has([data-image-ring]))]:opacity-100 pointer-coarse:size-11 pointer-coarse:min-w-11 pointer-coarse:opacity-100"
        onPress={({ target }) => open(target)}
      >
        <Maximize2 aria-hidden="true" className="size-4" />
      </Button>
      {element}
    </>
  );
}

/** The picture and its caption in one frame. */
export const figureImage: BlockStyleOf<'image'> = {
  block: 'image',
  id: 'figure',
  label: { en: 'Caption', 'zh-CN': '带说明' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 20.5h42" />
      <path d="m3 18 10-8 7 5 8-7 14 10" />
      <path d="M7 24.5h16" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    imageBox,
    'my-5! first:mt-0! last:mb-0! overflow-hidden rounded-xl border border-separator bg-surface text-surface-foreground',
    '[&>figcaption]:mt-0! [&>figcaption]:px-3 [&>figcaption]:py-2.5 [&>figcaption]:text-start!',
    'outline-offset-1 outline-focus has-[[data-image-ring]]:outline-2 [&_[data-image-ring]]:hidden',
    '[&>[data-image-frame]]:rounded-none [&_img]:rounded-none [&_img]:border-0',
  ].join(' '),
  Footer,
};
