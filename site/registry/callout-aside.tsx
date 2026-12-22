'use client';

import {
  BlockCaption,
  type BlockStylePartProps,
  BlockStylePreview,
  type CalloutBlockStyle,
  CalloutIcon,
  useEditorMessages,
} from 'heroui-editor';

function Header({ editor, blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  return (
    <>
      <CalloutIcon
        editor={editor}
        blockKey={blockKey}
        className="-ms-1.5 text-(--callout-soft-foreground)"
      />
      <BlockCaption
        blockKey={blockKey}
        label={callout.title}
        className="-ms-1.5 font-semibold"
      />
    </>
  );
}

/** No box: title and icon in a column of their own, the text beside them. */
export const asideCallout: CalloutBlockStyle = {
  block: 'callout',
  id: 'aside',
  label: { en: 'Side note', 'zh-CN': '旁注' },
  preview: (
    <BlockStylePreview>
      <path d="M2 3h42M2 27h42" strokeOpacity=".5" />
      <circle cx="6" cy="10" r="3" />
      <path d="M3 18h9" />
      <path d="M19 9.5h25M19 15h25M19 20.5h15" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    '@container border-y border-separator py-4 text-foreground',
    '@lg:[&>[data-callout-head]]:float-start @lg:[&>[data-callout-head]]:w-36 [&>[data-callout-head]]:flex [&>[data-callout-head]]:flex-col [&>[data-callout-head]]:items-start [&>[data-callout-head]]:gap-1 [&>[data-callout-head]]:text-sm',
    '@lg:[&>[data-callout-body]]:ms-42 [&>[data-callout-body]]:min-h-16',
  ].join(' '),
  Header,
};
