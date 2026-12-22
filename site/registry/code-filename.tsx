'use client';

import { Button } from '@heroui/react';
import {
  BlockCaption,
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CodeLanguageMenu,
  CopyCodeButton,
  readCodeSource,
  useBlockLook,
  useEditorMessages,
  useLocalizedText,
} from 'heroui-editor';
import { Download, FileCode2 } from 'lucide-react';

const words = {
  download: { en: 'Download file', 'zh-CN': '下载文件' },
};

function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** A title bar: file icon, name to edit in place, and the file to download. */
function Header({ editor, blockKey, language }: CodeHeaderProps) {
  const text = useLocalizedText();
  const { blockStyles } = useEditorMessages();
  const { caption } = useBlockLook(blockKey);
  const download = () =>
    downloadText(
      caption.split('/').at(-1) || 'code.txt',
      readCodeSource(editor, blockKey)
    );
  return (
    <span className="-mx-4 mb-3 flex h-10 select-none items-center gap-1 border-b border-separator bg-surface ps-4 pe-1.5 font-sans text-[0.8125rem] text-foreground">
      <FileCode2 aria-hidden="true" className="size-4 shrink-0 text-muted" />
      <BlockCaption
        blockKey={blockKey}
        label={blockStyles.fileName}
        className="font-medium"
      />
      <span className="ms-auto flex shrink-0 items-center text-muted">
        <CodeLanguageMenu
          editor={editor}
          language={language}
          blockKey={blockKey}
          className="text-muted max-sm:hidden"
        />
        <BlockStyleButton blockKey={blockKey} />
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={text(words.download)}
          onPress={download}
          className="size-8 min-w-8 rounded-md text-muted"
        >
          <Download aria-hidden="true" className="size-3.5" />
        </Button>
        <CopyCodeButton compact blockKey={blockKey} />
      </span>
    </span>
  );
}

export const filenameCode: CodeBlockStyle = {
  block: 'code',
  id: 'filename',
  label: { en: 'File name', 'zh-CN': '文件名' },
  preview: (
    <BlockStylePreview>
      <path
        d="M2 10V6a4 4 0 0 1 4-4h34a4 4 0 0 1 4 4v4Z"
        fill="currentColor"
        fillOpacity=".25"
        stroke="none"
      />
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M2 10h42M8 6h10" />
      <path d="M8 16h20M8 21.5h13" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'rounded-xl border border-separator bg-surface-secondary px-4 pb-3 text-foreground',
  Header,
};
