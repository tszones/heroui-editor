'use client';

import {
  BlockCaption,
  type BlockStylePartProps,
  BlockStylePreview,
  type CalloutBlockStyle,
  CalloutIcon,
  useBlockLook,
  useEditorMessages,
} from 'heroui-editor';

function Header({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  const { caption } = useBlockLook(blockKey);
  return (
    <>
      <CalloutIcon editor={editor} blockKey={blockKey} />
      {caption ? (
        <BlockCaption
          blockKey={blockKey}
          label={callout.title}
          className="font-semibold"
        />
      ) : null}
    </>
  );
}

/** A tinted box with the icon beside the text. */
export const softCallout: CalloutBlockStyle = {
  block: 'callout',
  id: 'soft',
  label: { en: 'Soft', 'zh-CN': '底色' },
  preview: (
    <BlockStylePreview>
      <rect
        x="1"
        y="5"
        width="44"
        height="20"
        rx="5"
        fill="currentColor"
        fillOpacity=".25"
        stroke="none"
      />
      <circle cx="10" cy="15" r="3.5" />
      <path d="M19 12.5h19M19 18h12" strokeOpacity=".7" />
    </BlockStylePreview>
  ),
  className: [
    'grid grid-cols-[auto_1fr] items-start gap-x-1.5 rounded-xl bg-(--callout-soft) p-2.5 text-foreground',
    '[&>[data-callout-head]]:contents [&>[data-callout-head]]:text-(--callout-soft-foreground)',
    '[&>[data-callout-body]]:col-start-2 [&>[data-callout-body]]:min-w-0 [&>[data-callout-body]]:px-1.5 [&>[data-callout-body]]:py-0.5',
  ].join(' '),
  Header,
};
