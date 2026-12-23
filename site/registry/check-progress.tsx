'use client';

import { Button, ProgressBar } from '@heroui/react';
import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useListItems,
  useLocalizedText,
} from 'heroui-editor';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

const words = {
  progress: { en: 'Progress', 'zh-CN': '进度' },
  hide: { en: 'Hide done', 'zh-CN': '隐藏已完成' },
  show: { en: 'Show done', 'zh-CN': '显示已完成' },
};

/** Progress of the list, and a switch for the finished items. */
function Header({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const items = useListItems(blockKey);
  const [isHidden, setHidden] = useState(false);
  const done = items.filter(({ checked }) => checked).length;
  const toggle = () => {
    editor
      .getElementByKey(blockKey)
      ?.toggleAttribute('data-hide-done', !isHidden);
    setHidden(!isHidden);
  };
  const Icon = isHidden ? Eye : EyeOff;
  return (
    <>
      <ProgressBar
        aria-label={text(words.progress)}
        value={done}
        maxValue={Math.max(items.length, 1)}
        color={done === items.length ? 'success' : 'accent'}
        size="sm"
        className="flex-1"
      >
        <ProgressBar.Track>
          <ProgressBar.Fill />
        </ProgressBar.Track>
      </ProgressBar>
      <span className="text-sm text-muted tabular-nums">
        {done}/{items.length}
      </span>
      <Button
        size="sm"
        variant="ghost"
        aria-pressed={isHidden}
        isDisabled={done === 0 && !isHidden}
        onPress={toggle}
        className="h-7 gap-1.5 rounded-md px-2 text-[0.8125rem] text-muted"
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {text(isHidden ? words.show : words.hide)}
      </Button>
    </>
  );
}

/** A progress bar above the list. Finished items can be put away. */
export const progressCheck: BlockStyleOf<'check'> = {
  block: 'check',
  id: 'progress',
  label: { en: 'Progress', 'zh-CN': '进度' },
  preview: (
    <BlockStylePreview>
      <path d="M4 5h38" strokeWidth="3" strokeOpacity=".3" />
      <path d="M4 5h16" strokeWidth="3" />
      <rect x="4" y="12" width="6" height="6" rx="1.5" fill="currentColor" />
      <rect x="4" y="21" width="6" height="6" rx="1.5" />
      <path d="M16 15h20M16 24h24" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'my-4! first:mt-0! last:mb-0! rounded-xl border border-separator px-4 pt-2.5 pb-3 [&>[data-block-head]]:mb-2 [&>[data-block-head]]:flex [&>[data-block-head]]:items-center [&>[data-block-head]]:gap-3 [&[data-hide-done]_li[data-editor-listitem-checked=true]]:hidden',
  Header,
};
