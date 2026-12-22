'use client';

import { Button } from '@heroui/react';
import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useListItems,
  useLocalizedText,
} from 'heroui-editor';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useState } from 'react';

const words = {
  step: { en: 'Step', 'zh-CN': '第' },
  of: { en: 'of', 'zh-CN': '步，共' },
  end: { en: '', 'zh-CN': '步' },
  previous: { en: 'Previous step', 'zh-CN': '上一步' },
  next: { en: 'Next step', 'zh-CN': '下一步' },
};

/** Walks through the steps. The place is the reader's and is not saved. */
function Header({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const items = useListItems(blockKey);
  const [step, setStep] = useState(0);
  const current = Math.min(step, items.length - 1);
  const mark = useCallback(
    (element: HTMLElement | null) => {
      if (!element) return;
      for (const [index, { key }] of items.entries()) {
        const item = editor.getElementByKey(key);
        item?.toggleAttribute('data-step-done', index < current);
        if (index === current) item?.setAttribute('aria-current', 'step');
        else item?.removeAttribute('aria-current');
      }
    },
    [editor, items, current]
  );
  const arrow = 'size-7 min-w-7 text-muted';
  return (
    <>
      <span ref={mark} className="text-sm text-muted tabular-nums">
        {text(words.step)} {current + 1} {text(words.of)} {items.length}{' '}
        {text(words.end)}
      </span>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={text(words.previous)}
        isDisabled={current <= 0}
        onPress={() => setStep(current - 1)}
        className={`ms-auto ${arrow}`}
      >
        <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Button>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={text(words.next)}
        isDisabled={current >= items.length - 1}
        onPress={() => setStep(current + 1)}
        className={arrow}
      >
        <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
      </Button>
    </>
  );
}

/** Numbers on a line, with the current step filled in. */
export const stepsNumber: BlockStyleOf<'number'> = {
  block: 'number',
  id: 'steps',
  label: { en: 'Steps', 'zh-CN': '步骤' },
  preview: (
    <BlockStylePreview>
      <path d="M8 6v18" strokeOpacity=".4" />
      <circle cx="8" cy="5.5" r="3" fill="currentColor" />
      <circle cx="8" cy="15" r="3" fill="var(--overlay)" />
      <circle cx="8" cy="24.5" r="3" fill="var(--overlay)" />
      <path d="M17 5.5h24M17 15h18M17 24.5h21" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    'my-4! first:mt-0! last:mb-0! list-none',
    '[&>[data-block-head]]:mb-3 [&>[data-block-head]]:flex [&>[data-block-head]]:items-center [&>[data-block-head]]:border-b [&>[data-block-head]]:border-separator [&>[data-block-head]]:pb-1.5',
    '[&>li:not([role])]:relative [&>li:not([role])]:min-h-10 [&>li:not([role])]:ps-10 [&>li:not([role])]:pb-4 [&>li:not([role]):last-child]:pb-0',
    '[&>li:not([role],.list-none)]:before:absolute [&>li:not([role],.list-none)]:before:start-0 [&>li:not([role],.list-none)]:before:top-0 [&>li:not([role],.list-none)]:before:z-1 [&>li:not([role],.list-none)]:before:flex [&>li:not([role],.list-none)]:before:size-6.5 [&>li:not([role],.list-none)]:before:items-center [&>li:not([role],.list-none)]:before:justify-center [&>li:not([role],.list-none)]:before:rounded-full [&>li:not([role],.list-none)]:before:border [&>li:not([role],.list-none)]:before:border-border [&>li:not([role],.list-none)]:before:bg-surface [&>li:not([role],.list-none)]:before:text-xs [&>li:not([role],.list-none)]:before:font-semibold [&>li:not([role],.list-none)]:before:text-surface-foreground [&>li:not([role],.list-none)]:before:tabular-nums [&>li:not([role],.list-none)]:before:content-[counter(list-item,var(--list-numbering,decimal))]',
    '[&>li:not([role],:last-child)]:after:absolute [&>li:not([role],:last-child)]:after:start-3.25 [&>li:not([role],:last-child)]:after:top-6.5 [&>li:not([role],:last-child)]:after:bottom-0 [&>li:not([role],:last-child)]:after:w-px [&>li:not([role],:last-child)]:after:bg-separator',
    '[&>.list-none]:after:top-0! [&>li[aria-current]]:before:border-accent! [&>li[aria-current]]:before:bg-accent! [&>li[aria-current]]:before:text-accent-foreground! [&>li[data-step-done]]:before:border-transparent! [&>li[data-step-done]]:before:bg-accent-soft! [&>li[data-step-done]]:before:text-accent-soft-foreground! [&>li[data-step-done]]:after:bg-accent!',
  ].join(' '),
  Header,
};
