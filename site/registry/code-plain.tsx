'use client';

import {
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CodeLanguageMenu,
  CopyCodeButton,
} from 'heroui-editor';

function Header({ editor, blockKey, language }: CodeHeaderProps) {
  return (
    <span className="-ms-2 -me-2 -mt-1.5 mb-1 flex select-none items-center justify-between font-sans text-xs text-muted">
      <CodeLanguageMenu
        editor={editor}
        language={language}
        blockKey={blockKey}
        className="h-8 min-w-0 text-muted hover:text-foreground"
      />
      <span className="flex items-center">
        <BlockStyleButton blockKey={blockKey} />
        <CopyCodeButton blockKey={blockKey} />
      </span>
    </span>
  );
}

export const plainCode: CodeBlockStyle = {
  block: 'code',
  id: 'plain',
  label: { en: 'Plain', 'zh-CN': '简洁' },
  preview: (
    <BlockStylePreview>
      <rect x="1.75" y="1.75" width="42.5" height="26.5" rx="4" />
      <path d="M8 9.5h12M8 15h22M8 20.5h16" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'rounded-lg border border-separator bg-surface-secondary px-4 py-3 text-foreground',
  Header,
};
