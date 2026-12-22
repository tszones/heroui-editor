'use client';

import { Button, Modal } from '@heroui/react';
import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  imageBox,
  useBlockImage,
  useEditorEditable,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { Maximize2 } from 'lucide-react';

const words = {
  enlarge: { en: 'Enlarge image', 'zh-CN': '放大图片' },
};

const largeOnTouch =
  'pointer-coarse:size-11 pointer-coarse:min-w-11 pointer-coarse:opacity-100';
const coveringOnTouch =
  'pointer-coarse:inset-x-0 pointer-coarse:top-0 pointer-coarse:h-auto pointer-coarse:w-full pointer-coarse:opacity-0!';

/**
 * Shows the image large from its top corner. On a touch screen a picture that
 * is only read opens where it is tapped; while writing, a tap selects it.
 */
function Footer({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const image = useBlockImage(blockKey);
  const editable = useEditorEditable();
  const { table } = useEditorMessages();
  if (!image) return null;
  const { width, height, link } = image;
  const covers = !editable && !link && width && height;
  return (
    <Modal>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={text(words.enlarge)}
        style={covers ? { aspectRatio: `${width} / ${height}` } : undefined}
        className={`absolute end-2 top-2 size-8 min-w-8 rounded-lg bg-overlay text-overlay-foreground opacity-0 shadow-overlay in-[figure:is(:hover,:focus-within,:has([data-image-ring]))]:opacity-100 ${covers ? coveringOnTouch : largeOnTouch}`}
      >
        <Maximize2 aria-hidden="true" className="size-4" />
      </Button>
      <Modal.Backdrop>
        <Modal.Container size="cover">
          <Modal.Dialog
            aria-label={image.altText || text(words.enlarge)}
            className="h-fit! min-h-0! w-fit max-w-full items-center justify-center p-3"
          >
            <Modal.CloseTrigger aria-label={table.closeDialog} />
            <img
              src={image.src}
              alt={image.altText}
              referrerPolicy="no-referrer"
              className="max-h-[85dvh] max-w-full rounded-lg object-contain"
            />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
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
