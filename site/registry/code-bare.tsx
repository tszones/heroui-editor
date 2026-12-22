'use client';

import {
  BlockStyleButton,
  BlockStylePreview,
  type CodeBlockStyle,
  type CodeHeaderProps,
  CodeLanguageMenu,
  CopyCodeButton,
} from 'heroui-editor';

/**
 * No bar: the controls float in the corner while the block is in use. With a
 * finger there is no hover, so they stay, in a row of their own.
 */
function Header({ editor, blockKey, language }: CodeHeaderProps) {
  return (
    <span className="absolute end-0 top-0 flex select-none items-center rounded-lg bg-overlay text-muted opacity-0 shadow-surface transition-opacity group-focus-within/code:opacity-100 group-hover/code:opacity-100 focus-within:opacity-100 motion-reduce:transition-none pointer-coarse:static pointer-coarse:-ms-2.5 pointer-coarse:bg-transparent pointer-coarse:opacity-100 pointer-coarse:shadow-none">
      <CodeLanguageMenu
        editor={editor}
        language={language}
        blockKey={blockKey}
        className="text-muted"
      />
      <BlockStyleButton blockKey={blockKey} />
      <CopyCodeButton compact blockKey={blockKey} />
    </span>
  );
}

export const bareCode: CodeBlockStyle = {
  block: 'code',
  id: 'bare',
  label: { en: 'No fill', 'zh-CN': '无底色' },
  preview: (
    <BlockStylePreview>
      <path d="M3 3v24" />
      <path d="M10 7h12M10 15h26M10 23h17" strokeOpacity=".6" />
    </BlockStylePreview>
  ),
  className:
    'group/code min-h-8 border-s border-separator ps-4 text-foreground [--code-fill:var(--editor-canvas-fill)]',
  Header,
};
