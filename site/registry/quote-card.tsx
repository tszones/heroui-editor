'use client';

import { Button, Tooltip } from '@heroui/react';
import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  readBlockText,
  useBlockLook,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { Check, Copy, Quote } from 'lucide-react';
import { useState } from 'react';

const words = { copy: { en: 'Copy quote', 'zh-CN': '复制引用' } };

function Mark() {
  return (
    <Quote
      aria-hidden="true"
      className="size-6 fill-current text-muted opacity-40 rtl:-scale-x-100"
    />
  );
}

/** Source on one side, a button that copies text and source on the other. */
function Source({ editor, blockKey }: BlockStylePartProps) {
  const { blockStyles } = useEditorMessages();
  const { caption } = useBlockLook(blockKey);
  const text = useLocalizedText();
  const [isCopied, setCopied] = useState(false);
  const copy = async () => {
    const quote = readBlockText(editor, blockKey);
    try {
      await navigator.clipboard.writeText(
        caption ? `${quote}\n— ${caption}` : quote
      );
    } catch {
      // Not every page may write to the clipboard. The text can be selected.
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const Icon = isCopied ? Check : Copy;
  return (
    <>
      <BlockCaption
        blockKey={blockKey}
        label={blockStyles.source}
        className="-ms-1.5 text-sm text-muted"
      />
      <Tooltip delay={600}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={text(words.copy)}
          onPress={copy}
          className="ms-auto size-8 min-w-8 text-muted"
        >
          <Icon aria-hidden="true" className="size-4" />
        </Button>
        <Tooltip.Content>{text(words.copy)}</Tooltip.Content>
      </Tooltip>
    </>
  );
}

/** A card with the source in its footer. */
export const cardQuote: BlockStyleOf<'quote'> = {
  block: 'quote',
  id: 'card',
  label: { en: 'Card', 'zh-CN': '卡片' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M8 6.5v3M11.5 6.5v3" strokeWidth="2.5" />
      <path d="M8 14h30M8 18.5h18" strokeOpacity=".6" />
      <path d="M8 24h9M35.5 24h2.5" />
    </BlockStylePreview>
  ),
  className:
    'rounded-xl border border-separator bg-surface px-5 pt-4 pb-3 text-surface-foreground [&>[data-block-head]]:mb-2 [&>[data-block-foot]]:mt-3 [&>[data-block-foot]]:flex [&>[data-block-foot]]:items-center [&>[data-block-foot]]:gap-2',
  Header: Mark,
  Footer: Source,
};
