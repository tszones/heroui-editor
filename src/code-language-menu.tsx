import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor, NodeKey } from 'lexical';
import { Check, ChevronDown } from 'lucide-react';

import {
  codeLanguageLabel,
  codeLanguages,
  setCodeLanguage,
} from './code-block.ts';
import { useEditorMessages } from './editor-messages.tsx';

/** Change the grammar for the code block around the caret. */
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
  const { commands } = useEditorMessages();
  const current = language ? codeLanguageLabel(language) : commands.plainText;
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
        <Dropdown.Menu
          aria-label={commands.codeLanguage}
          onAction={(key) => {
            const value = key === 'plain' ? null : (key as string);
            setCodeLanguage(editor, value, blockKey);
          }}
        >
          {codeLanguages.map((entry) => {
            const key = entry.value ?? 'plain';
            const isActive = (language ?? null) === entry.value;
            const label = entry.label;
            return (
              <Dropdown.Item
                key={key}
                id={key}
                textValue={label}
                className="rounded-md"
              >
                <Label>{label}</Label>
                {isActive ? (
                  <Check className="ms-auto size-3.5 text-(--accent-text)" />
                ) : null}
              </Dropdown.Item>
            );
          })}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
