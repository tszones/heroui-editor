import { Button, Dropdown } from '@heroui/react';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { LexicalEditor, NodeKey } from 'lexical';
import { ChevronDown } from 'lucide-react';

import { codeClasses } from './block-classes.ts';
import { cn } from './cn.ts';
import { codeLanguageLabel } from './code-block.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { CodeLanguageList } from './panels-on-demand.tsx';

/** Changes the grammar of a code block. A read-only block shows it as text. */
export function CodeLanguageMenu({
  editor,
  language,
  blockKey,
  className,
}: {
  editor: LexicalEditor;
  language: string | null;
  /** Target a specific code block, even when it does not own the selection. */
  blockKey?: NodeKey;
  className?: string;
}) {
  const editable = useLexicalEditable();
  const { commands } = useEditorMessages();
  const current = language ? codeLanguageLabel(language) : commands.plainText;
  if (blockKey && !editable)
    return (
      <span className={cn(codeClasses.language, className)}>{current}</span>
    );
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`${commands.codeLanguage}: ${current}`}
        className={`h-8 gap-1.5 rounded-md pe-1.5 ${className ?? ''}`}
      >
        <span className="truncate text-sm font-medium">{current}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <CodeLanguageList
          editor={editor}
          language={language}
          blockKey={blockKey}
        />
      </Dropdown.Popover>
    </Dropdown>
  );
}
