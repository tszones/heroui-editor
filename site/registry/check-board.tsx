'use client';

import {
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useListItems,
  useLocalizedText,
} from 'heroui-editor';

const words = {
  todo: { en: 'To do', 'zh-CN': '待办' },
  done: { en: 'Done', 'zh-CN': '已完成' },
};

function Header({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const items = useListItems(blockKey);
  const done = items.filter(({ checked }) => checked).length;
  return [
    ['todo', words.todo, items.length - done] as const,
    ['done', words.done, done] as const,
  ].map(([name, label, count]) => (
    <span
      key={name}
      data-column={name}
      className="flex items-baseline gap-2 text-sm font-semibold"
    >
      {text(label)}
      <span className="font-normal text-muted tabular-nums">{count}</span>
    </span>
  ));
}

/** Two columns. Checking an item moves it to the other one. */
export const boardCheck: BlockStyleOf<'check'> = {
  block: 'check',
  id: 'board',
  label: { en: 'Two columns', 'zh-CN': '两列' },
  preview: (
    <BlockStylePreview>
      <path d="M4 5h9M27 5h9" />
      <rect x="4" y="11" width="5" height="5" rx="1.25" />
      <rect x="4" y="20" width="5" height="5" rx="1.25" />
      <rect x="27" y="11" width="5" height="5" rx="1.25" fill="currentColor" />
      <path d="M13 13.5h6M13 22.5h6M36 13.5h6" strokeOpacity=".6" />
      <path d="M23 3v24" strokeOpacity=".35" />
    </BlockStylePreview>
  ),
  className: [
    'my-4! first:mt-0! last:mb-0! grid grid-flow-row-dense grid-cols-2 gap-x-6 gap-y-1.5',
    '[&>[data-block-head]]:contents [&_[data-column]]:mb-1 [&_[data-column]]:border-b [&_[data-column]]:border-separator [&_[data-column]]:pb-1.5',
    '[&>li]:col-start-1 [&>li]:min-w-0 [&>li]:wrap-anywhere [&>li[data-editor-listitem-checked=true]]:col-start-2 [&>li[data-editor-listitem-checked=true]+li:not([data-editor-listitem-checked=true])]:col-start-2',
  ].join(' '),
  Header,
};
