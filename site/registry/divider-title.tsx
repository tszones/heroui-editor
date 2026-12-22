'use client';

import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useLocalizedText,
} from 'heroui-editor';

const words = { title: { en: 'Section title', 'zh-CN': '分节标题' } };

function Title({ blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  return (
    <BlockCaption
      blockKey={blockKey}
      label={text(words.title)}
      className="text-center text-sm font-medium text-foreground"
    />
  );
}

/** A line with a title in the middle. */
export const titleDivider: BlockStyleOf<'divider'> = {
  block: 'divider',
  id: 'title',
  label: { en: 'Title', 'zh-CN': '带标题' },
  preview: (
    <BlockStylePreview>
      <path d="M4 15h9M33 15h9" />
      <path d="M18 15h10" strokeWidth="3" />
      <path d="M4 5h30M4 25h24" strokeOpacity=".3" />
    </BlockStylePreview>
  ),
  className:
    'flex h-auto items-center gap-3 overflow-visible text-foreground before:h-px before:flex-1 before:bg-separator after:h-px after:flex-1 after:bg-separator',
  Footer: Title,
};
