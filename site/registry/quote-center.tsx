'use client';

import {
  BlockCaption,
  type BlockStyleOf,
  type BlockStylePartProps,
  BlockStylePreview,
  useEditorMessages,
} from 'heroui-editor';

function Source({ blockKey }: BlockStylePartProps) {
  const { blockStyles } = useEditorMessages();
  return (
    <BlockCaption
      blockKey={blockKey}
      label={blockStyles.source}
      className="text-center text-sm font-normal text-muted"
    />
  );
}

/** Large and centered, with room for the source below. */
export const centerQuote: BlockStyleOf<'quote'> = {
  block: 'quote',
  id: 'center',
  label: { en: 'Centered', 'zh-CN': '居中' },
  preview: (
    <BlockStylePreview>
      <path d="M7 9h32M12 15h22" strokeWidth="2.5" />
      <path d="M18 23h10" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'mx-auto my-8! first:mt-0! last:mb-0! max-w-lg text-center text-xl leading-8 font-medium text-balance text-foreground [&>[data-block-foot]]:mt-3 [&>[data-block-foot]]:flex [&>[data-block-foot]]:justify-center',
  Footer: Source,
};
