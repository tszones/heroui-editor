import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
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
}: {
  editor: LexicalEditor;
  language: string | null;
}) {
  const { commands } = useEditorMessages();
  const labelFor = (value: string | null, fallback: string) =>
    value ? fallback : commands.plainText;
  return (
    <Dropdown>
      <Button size="sm" variant="ghost" className="gap-1.5 pe-1.5">
        <span className="text-[0.8125rem] font-medium">
          {labelFor(language, codeLanguageLabel(language))}
        </span>
        <ChevronDown className="size-3.5 text-muted" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label={commands.codeLanguage}
          onAction={(key) => {
            const value = key === 'plain' ? null : (key as string);
            setCodeLanguage(editor, value);
          }}
        >
          {codeLanguages.map((entry) => {
            const key = entry.value ?? 'plain';
            const isActive = (language ?? null) === entry.value;
            const label = labelFor(entry.value, entry.label);
            return (
              <Dropdown.Item key={key} id={key} textValue={label}>
                <Label>{label}</Label>
                {isActive ? (
                  <Check className="ms-auto size-3.5 text-accent" />
                ) : null}
              </Dropdown.Item>
            );
          })}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
