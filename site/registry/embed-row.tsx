'use client';

import { Button, Tooltip } from '@heroui/react';
import {
  type BlockStyleOf,
  BlockStylePreview,
  EmbedRemoveButton,
  type EmbedViewProps,
  useBlockLook,
  useLocalizedText,
} from 'heroui-editor';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { useState } from 'react';

const words = { copy: { en: 'Copy link', 'zh-CN': '复制链接' } };

/** Name and address on one line. */
function Row({ blockKey, url, provider }: EmbedViewProps) {
  const text = useLocalizedText();
  const { caption } = useBlockLook(blockKey);
  const [isCopied, setCopied] = useState(false);
  const { host, pathname } = new URL(url);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Not every page may write to the clipboard. The address stays visible.
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const Icon = isCopied ? Check : Copy;
  return (
    <div className="flex items-center gap-1 rounded-xl border border-separator bg-surface p-1.5 text-surface-foreground">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none hover:bg-default focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span className="max-w-1/2 shrink-0 truncate text-sm font-medium">
          {caption || provider}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm text-muted">
          {host.replace(/^www\./, '')}
          {pathname}
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted rtl:-scale-x-100"
        />
      </a>
      <Tooltip delay={600}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={text(words.copy)}
          onPress={copy}
          className="text-muted pointer-coarse:size-11"
        >
          <Icon aria-hidden="true" className="size-4" />
        </Button>
        <Tooltip.Content>{text(words.copy)}</Tooltip.Content>
      </Tooltip>
      <EmbedRemoveButton
        blockKey={blockKey}
        provider={provider}
        className="text-muted"
      />
    </div>
  );
}

export const rowEmbed: BlockStyleOf<'embed'> = {
  block: 'embed',
  id: 'row',
  label: { en: 'One line', 'zh-CN': '单行' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="9" width="42.5" height="12" rx="4" />
      <path d="M7 15h7" strokeWidth="2.5" />
      <path d="M19 15h11" strokeOpacity=".6" />
      <path d="m36 17 3.5-3.5M36.5 13.25h3v3" />
    </BlockStylePreview>
  ),
  className: 'my-3',
  View: Row,
};
