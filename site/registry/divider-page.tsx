'use client';

import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useLocalizedText,
} from 'heroui-editor';

const words = { page: { en: 'New page', 'zh-CN': '新的一页' } };

function Page({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  return (
    <BlockCaption
      blockKey={blockKey}
      label={text(words.page)}
      className="text-center text-xs text-muted"
    />
  );
}

/** Ends the page: what follows prints on a new one. */
export const pageDivider: BlockStyleOf<'divider'> = {
  block: 'divider',
  id: 'page',
  label: { en: 'New page', 'zh-CN': '分页' },
  preview: (
    <BlockStylePreview>
      <path d="M8 2v6a2 2 0 0 0 2 2h26a2 2 0 0 0 2-2V2" />
      <path d="M17 15h12" strokeOpacity=".6" />
      <path d="M8 28v-6a2 2 0 0 1 2-2h26a2 2 0 0 1 2 2v6" />
    </BlockStylePreview>
  ),
  className:
    'my-8! flex h-9 items-center justify-center overflow-visible border-y border-border bg-surface-secondary print:my-0! print:h-0 print:break-after-page print:overflow-hidden print:border-0',
  Footer: Page,
};
