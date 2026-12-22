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

const words = {
  more: { en: 'Read more', 'zh-CN': '展开全文' },
  less: { en: 'Show less', 'zh-CN': '收起' },
};

function Toggle({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const isOpen = useSectionOpen(blockKey);
  return (
    <Button
      size="sm"
      variant="secondary"
      aria-expanded={isOpen}
      onPress={() => setSectionOpen(editor, blockKey, !isOpen)}
    >
      {text(isOpen ? words.less : words.more)}
    </Button>
  );
}

/** Closed, the first lines stay readable and fade out. */
export const previewCollapsible: BlockStyleOf<'collapsible'> = {
  block: 'collapsible',
  id: 'preview',
  label: { en: 'First lines', 'zh-CN': '露出开头' },
  preview: (
    <BlockStylePreview>
      <path d="M3 4.5h20" strokeWidth="2.5" />
      <path d="M3 11h40" />
      <path d="M3 16h40" strokeOpacity=".4" />
      <rect x="13" y="20.5" width="20" height="7" rx="3.5" />
    </BlockStylePreview>
  ),
  className: [
    '[&>summary]:list-none [&>summary]:px-0 [&>summary]:py-1 [&>summary]:text-lg [&>summary::-webkit-details-marker]:hidden [&>div]:px-0 [&>div]:py-0',
    'pb-12 [&>summary>[data-block-head]]:absolute [&>summary>[data-block-head]]:bottom-0 [&>summary>[data-block-head]]:start-0 [&>summary>[data-block-head]]:text-base',
    '[&:not([open])::details-content]:max-h-18 [&:not([open])::details-content]:overflow-hidden [&:not([open])::details-content]:[content-visibility:visible] [&:not([open])::details-content]:[mask-image:linear-gradient(to_bottom,black_30%,transparent)]',
  ].join(' '),
  Header: Toggle,
};
