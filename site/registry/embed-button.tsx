'use client';

import { buttonVariants } from '@heroui/react';
import {
  BlockCaption,
  type BlockStyleOf,
  BlockStylePreview,
  EmbedRemoveButton,
  type EmbedViewProps,
  useBlockLook,
  useEditorEditable,
  useLocalizedText,
} from 'heroui-editor';
import { ArrowUpRight } from 'lucide-react';

const words = { open: { en: 'Open link', 'zh-CN': '打开链接' } };

/** While editing, the button's text is a field; the arrow opens the link. */
function LinkButton({ blockKey, url, provider }: EmbedViewProps) {
  const text = useLocalizedText();
  const editable = useEditorEditable();
  const { caption } = useBlockLook(blockKey);
  const arrow = (
    <ArrowUpRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
  );
  const look = buttonVariants({ variant: 'primary', size: 'lg' });
  if (!editable)
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={look}>
        {caption || text(words.open)}
        {arrow}
      </a>
    );
  return (
    <span className="relative inline-flex max-w-full px-10 pointer-coarse:px-12">
      <span className={look}>
        <BlockCaption
          blockKey={blockKey}
          label={text(words.open)}
          className="text-center placeholder:text-inherit! hover:bg-transparent! focus:bg-transparent!"
        />
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={text(words.open)}
          className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-current"
        >
          {arrow}
        </a>
      </span>
      <EmbedRemoveButton
        blockKey={blockKey}
        provider={provider}
        className="absolute end-0 top-1/2 -translate-y-1/2 text-muted"
      />
    </span>
  );
}

/** One big button, for the link the page is about. */
export const buttonEmbed: BlockStyleOf<'embed'> = {
  block: 'embed',
  id: 'button',
  label: { en: 'Button', 'zh-CN': '按钮' },
  preview: (
    <BlockStylePreview>
      <rect
        x="8"
        y="8.5"
        width="30"
        height="13"
        rx="6.5"
        fill="currentColor"
        stroke="none"
      />
      <path d="M15 15h11M29.5 16.5l2.5-2.5" stroke="var(--overlay)" />
    </BlockStylePreview>
  ),
  className: 'my-6! first:mt-0! last:mb-0! flex justify-center',
  View: LinkButton,
};
