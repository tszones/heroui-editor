'use client';

import { Button } from '@heroui/react';
import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  setSectionOpen,
  useLocalizedText,
  useSectionOpen,
} from 'heroui-editor';
import { Plus } from 'lucide-react';

const words = {
  open: { en: 'Show answer', 'zh-CN': '展开回答' },
  close: { en: 'Hide answer', 'zh-CN': '收起回答' },
};

/** Opening one question closes the others next to it. */
function Toggle({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const isOpen = useSectionOpen(blockKey);
  return (
    <Button
      isIconOnly
      variant="ghost"
      aria-label={text(isOpen ? words.close : words.open)}
      aria-expanded={isOpen}
      onPress={() =>
        setSectionOpen(editor, blockKey, !isOpen, { closeOthers: true })
      }
      className="size-10 min-w-10 rounded-full"
    >
      <Plus
        aria-hidden="true"
        className={`size-5 transition-transform duration-200 motion-reduce:transition-none ${isOpen ? 'rotate-45' : ''}`}
      />
    </Button>
  );
}

/** Questions under each other, one answer open at a time. */
export const questionCollapsible: BlockStyleOf<'collapsible'> = {
  block: 'collapsible',
  id: 'question',
  label: { en: 'Question', 'zh-CN': '问答' },
  preview: (
    <BlockStylePreview>
      <path d="M2 2.5h42M2 20h42" strokeOpacity=".4" />
      <path d="M3 8h22M39 5.5v5M36.5 8h5" />
      <path d="M3 14h28" strokeOpacity=".6" />
      <path d="M3 25.5h18M39 23v5M36.5 25.5h5" />
    </BlockStylePreview>
  ),
  className: [
    'my-0! border-b border-separator [&:not(:has(+[data-block-style=question]))]:mb-4!',
    '[&>summary]:flex! [&>summary]:list-none [&>summary]:items-center [&>summary]:gap-2 [&>summary]:px-0 [&>summary]:py-2 [&>summary]:text-lg [&>summary::-webkit-details-marker]:hidden [&>summary>p]:mb-0! [&>summary>p]:flex-1',
    '[&>summary>[data-block-head]]:ms-auto [&>summary>[data-block-head]]:shrink-0 [&>div]:px-0 [&>div]:pt-0 [&>div]:pe-12 [&>div]:pb-4 [&>div]:text-muted',
  ].join(' '),
  Header: Toggle,
};
