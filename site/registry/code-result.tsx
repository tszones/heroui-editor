'use client';

import { Button } from '@heroui/react';
import {
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CodeLanguageMenu,
  CopyCodeButton,
  useCodePart,
  useLocalizedText,
} from 'heroui-editor';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

const words = { result: { en: 'Result', 'zh-CN': '运行结果' } };

/** The last block is the result. It folds away and has nothing to copy. */
function ResultHeader({ editor, blockKey }: CodeHeaderProps) {
  const text = useLocalizedText();
  const [isOpen, setOpen] = useState(true);
  const toggle = () => {
    editor
      .getElementByKey(blockKey)
      ?.toggleAttribute('data-result-closed', isOpen);
    setOpen(!isOpen);
  };
  return (
    <span className="mb-1 flex h-9 select-none items-center">
      <Button
        size="sm"
        variant="ghost"
        aria-expanded={isOpen}
        onPress={toggle}
        className="-ms-2 h-7 gap-1.5 rounded-md px-2 font-sans text-xs font-medium text-muted"
      >
        <ChevronDown
          aria-hidden="true"
          className={`size-3.5 transition-transform motion-reduce:transition-none ${isOpen ? '' : '-rotate-90 rtl:rotate-90'}`}
        />
        {text(words.result)}
      </Button>
    </span>
  );
}

function Header(props: CodeHeaderProps) {
  const { editor, blockKey, language } = props;
  const { index, count } = useCodePart(blockKey);
  const isResult = count > 1 && index === count - 1;
  if (isResult) return <ResultHeader {...props} />;
  return (
    <span className="-ms-2 -me-2 mb-1 flex h-9 select-none items-center justify-between font-sans">
      <CodeLanguageMenu
        editor={editor}
        language={language}
        blockKey={blockKey}
        className="text-muted"
      />
      <span className="flex items-center">
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton blockKey={blockKey} />
      </span>
    </span>
  );
}

export const resultCode: CodeBlockStyle = {
  block: 'code',
  id: 'result',
  label: { en: 'With result', 'zh-CN': '带结果' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 18h42v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z"
        fill="currentColor"
        fillOpacity=".3"
        stroke="none"
      />
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 18h42" />
      <path d="M8 7.5h20M8 12.5h13M8 23h9" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'm-0! px-4 pt-0.5 pb-3 text-foreground [--code-fill:var(--surface)] not-first-of-type:last-of-type:border-t not-first-of-type:last-of-type:border-separator not-first-of-type:last-of-type:bg-surface-secondary not-first-of-type:last-of-type:text-muted not-first-of-type:last-of-type:[--code-fill:var(--surface-secondary)] data-result-closed:max-h-10 data-result-closed:overflow-y-hidden data-result-closed:pb-0',
  Header,
  group: {
    size: 2,
    className: 'overflow-hidden rounded-xl border border-separator bg-surface',
  },
};
