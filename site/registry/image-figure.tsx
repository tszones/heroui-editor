'use client';

import { Button, Modal } from '@heroui/react';
import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useBlockImage,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { Maximize2 } from 'lucide-react';

const words = {
  caption: { en: 'Caption', 'zh-CN': '图片说明' },
  enlarge: { en: 'Enlarge image', 'zh-CN': '放大图片' },
};

/** Caption on one side, a button that shows the image large on the other. */
function Footer({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const image = useBlockImage(blockKey);
  const { table } = useEditorMessages();
  return (
    <>
      <BlockCaption
        blockKey={blockKey}
        label={text(words.caption)}
        className="-ms-1.5 text-sm text-muted"
      />
      {image ? (
        <Modal>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={text(words.enlarge)}
            className="ms-auto size-8 min-w-8 text-muted"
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
      ) : null}
    </>
  );
}

/** Full width in a frame, with a caption. */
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
    'my-5! first:mt-0! last:mb-0! flex flex-col overflow-hidden rounded-xl border border-separator bg-surface text-surface-foreground',
    '[&>[data-block-foot]]:order-last [&>[data-block-foot]]:flex [&>[data-block-foot]]:items-center [&>[data-block-foot]]:gap-2 [&>[data-block-foot]]:px-3 [&>[data-block-foot]]:py-1.5',
    '[&>div:not([data-block-foot])]:w-full [&>div:not([data-block-foot])]:rounded-none [&_img]:w-full [&_img]:rounded-none [&_img]:border-0',
  ].join(' '),
  Footer,
};
