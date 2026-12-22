'use client';

import {
  BlockCaption,
  type BlockStylePartProps,
  BlockStylePreview,
  type CalloutBlockStyle,
  useBlockLook,
  useCallout,
  useEditorEditable,
  useEditorMessages,
} from 'heroui-editor';

/** The word itself says what kind of note it is, so there is no icon. */
function Header({ blockKey }: BlockStylePartProps) {
  const { callout } = useEditorMessages();
  const { tone } = useCallout(blockKey);
  const { caption } = useBlockLook(blockKey);
  const editable = useEditorEditable();
  return editable || caption ? (
    <BlockCaption
      blockKey={blockKey}
      label={callout[tone]}
      className="px-0! placeholder:text-inherit!"
    />
  ) : (
    <span>{callout[tone]}</span>
  );
}

export const labelCallout: CalloutBlockStyle = {
  block: 'callout',
  id: 'label',
  label: { en: 'Label', 'zh-CN': '标签' },
  preview: (
    <BlockStylePreview>
      <path d="M7 6.5H6a4 4 0 0 0-4 4V24a4 4 0 0 0 4 4h34a4 4 0 0 0 4-4V10.5a4 4 0 0 0-4-4H25" />
      <rect
        x="7"
        y="2.5"
        width="18"
        height="8"
        rx="4"
        fill="currentColor"
        stroke="none"
      />
      <path d="M8 17h26M8 22.5h16" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    'mt-7! rounded-xl border border-(--callout) px-4 pt-5 pb-3.5 text-foreground',
    '[&>[data-callout-head]]:absolute [&>[data-callout-head]]:start-3 [&>[data-callout-head]]:-top-3 [&>[data-callout-head]]:flex [&>[data-callout-head]]:h-6 [&>[data-callout-head]]:max-w-[calc(100%-1.5rem)] [&>[data-callout-head]]:items-center [&>[data-callout-head]]:rounded-full [&>[data-callout-head]]:bg-(--callout) [&>[data-callout-head]]:px-3 [&>[data-callout-head]]:text-xs [&>[data-callout-head]]:font-semibold [&>[data-callout-head]]:text-(--callout-foreground)',
  ].join(' '),
  Header,
  hasIcon: false,
};
