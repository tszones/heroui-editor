'use client';

import { Button } from '@heroui/react';
import {
  BlockCaption,
  type BlockStylePartProps,
  BlockStylePreview,
  type CalloutBlockStyle,
  CalloutIcon,
  useBlockLook,
  useCallout,
  useEditorEditable,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const words = {
  toggle: { en: 'Show or hide the text', 'zh-CN': '展开或收起正文' },
};

/** A title bar. The arrow folds the text away. */
function Header({ editor, blockKey }: BlockStylePartProps) {
  const text = useLocalizedText();
  const { callout } = useEditorMessages();
  const { tone } = useCallout(blockKey);
  const { caption } = useBlockLook(blockKey);
  const editable = useEditorEditable();
  const [isOpen, setOpen] = useState(true);
  const toggle = () => {
    editor
      .getElementByKey(blockKey)
      ?.toggleAttribute('data-callout-closed', isOpen);
    setOpen(!isOpen);
  };
  return (
    <>
      <CalloutIcon editor={editor} blockKey={blockKey} />
      {editable || caption ? (
        <BlockCaption
          blockKey={blockKey}
          label={callout[tone]}
          className="flex-1 px-1 font-semibold placeholder:text-inherit!"
        />
      ) : (
        <span className="flex-1 px-1 font-semibold">{callout[tone]}</span>
      )}
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={text(words.toggle)}
        aria-expanded={isOpen}
        onPress={toggle}
        className="size-8 min-w-8 rounded-md text-inherit"
      >
        <ChevronDown
          aria-hidden="true"
          className={`size-4 transition-transform motion-reduce:transition-none ${isOpen ? '' : '-rotate-90 rtl:rotate-90'}`}
        />
      </Button>
    </>
  );
}

export const titledCallout: CalloutBlockStyle = {
  block: 'callout',
  id: 'titled',
  label: { en: 'Title bar', 'zh-CN': '标题栏' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 12V6.5a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4V12Z"
        fill="currentColor"
        fillOpacity=".3"
        stroke="none"
      />
      <rect x="1.75" y="2.25" width="42.5" height="25.5" rx="4" />
      <path d="M7 7.25h12M36 6.25l2 2 2-2" />
      <path d="M7 18h28M7 23h17" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className: [
    'overflow-hidden rounded-xl border border-separator bg-surface text-surface-foreground',
    '[&>[data-callout-head]]:flex [&>[data-callout-head]]:h-10 [&>[data-callout-head]]:items-center [&>[data-callout-head]]:bg-(--callout-soft) [&>[data-callout-head]]:px-1.5 [&>[data-callout-head]]:text-(--callout-soft-foreground)',
    '[&>[data-callout-body]]:px-4 [&>[data-callout-body]]:py-3',
    '[&[data-callout-closed]>[data-callout-body]]:hidden',
  ].join(' '),
  Header,
};
