import { Dropdown, Label } from '@heroui/react';
import type { BaseSelection, LexicalEditor, NodeKey } from 'lexical';
import { Check, RemoveFormatting } from 'lucide-react';
import type { RefObject } from 'react';
import { setBlockAlignment } from './block-align.ts';
import { type BlockAlignment, blockAlignments } from './block-format.ts';
import { alignmentIcons } from './block-format-controls.tsx';
import { codeLanguages } from './code-block.ts';
import { setCodeLanguage } from './code-language-command.ts';
import { useEditorMessages } from './editor-messages.tsx';
import {
  type InsertSession,
  runInsert,
  useInsertItems,
} from './insert-menu.tsx';
import type { OutlineEntry } from './outline.ts';

/** What opens under the toolbar's buttons. Import it from `panels-on-demand.tsx`. */

export function InsertList({
  editor,
  saved,
  onOpen,
}: {
  editor: LexicalEditor;
  /** Where the caret was before the menu took the focus. */
  saved: RefObject<BaseSelection | null>;
  /** Some items ask for something first. */
  onOpen: (session: InsertSession) => void;
}) {
  const { writing } = useEditorMessages();
  const items = useInsertItems(editor, onOpen);
  return (
    <Dropdown.Menu
      aria-label={writing.insert}
      onAction={(key) => {
        const item = items.find(({ id }) => id === key);
        if (item) runInsert(editor, item, saved.current);
      }}
    >
      {items.map(({ id, icon: Icon, label }) => (
        <Dropdown.Item
          key={id}
          id={id}
          textValue={label}
          className="rounded-md"
        >
          <Icon className="size-4 text-muted" />
          <Label>{label}</Label>
        </Dropdown.Item>
      ))}
    </Dropdown.Menu>
  );
}

export function OutlineList({
  entries,
  onJump,
}: {
  entries: readonly OutlineEntry[];
  onJump: (key: string) => void;
}) {
  const { outline: labels } = useEditorMessages();
  return (
    <Dropdown.Menu
      aria-label={labels.menuLabel}
      onAction={(key) => onJump(String(key))}
    >
      {entries.map((entry) => (
        <Dropdown.Item
          key={entry.key}
          id={entry.key}
          textValue={entry.text || labels.untitled}
          className="rounded-md"
        >
          <span aria-hidden className="w-3 shrink-0 text-xs text-muted">
            {entry.level}
          </span>
          <Label className="truncate">{entry.text || labels.untitled}</Label>
        </Dropdown.Item>
      ))}
    </Dropdown.Menu>
  );
}

export function AlignmentList({
  editor,
  alignment,
}: {
  editor: LexicalEditor;
  alignment: BlockAlignment | null;
}) {
  const { alignments, commands } = useEditorMessages();
  return (
    <Dropdown.Menu
      aria-label={commands.alignment}
      onAction={(key) => {
        const value = key === 'reset' ? null : (key as BlockAlignment);
        setBlockAlignment(editor, value);
      }}
    >
      {blockAlignments.map((value) => {
        const Icon = alignmentIcons[value];
        const isActive = alignment === value;
        return (
          <Dropdown.Item
            key={value}
            id={value}
            textValue={alignments[value]}
            className="rounded-md"
          >
            <Icon className="size-4 text-muted" />
            <Label>{alignments[value]}</Label>
            {isActive ? (
              <Check className="ms-auto size-3.5 text-accent-soft-foreground" />
            ) : null}
          </Dropdown.Item>
        );
      })}
      <Dropdown.Item
        key="reset"
        id="reset"
        textValue={commands.defaultAlignment}
        className="rounded-md"
      >
        <RemoveFormatting className="size-4 text-muted" />
        <Label>{commands.defaultAlignment}</Label>
        {alignment === null ? (
          <Check className="ms-auto size-3.5 text-accent-soft-foreground" />
        ) : null}
      </Dropdown.Item>
    </Dropdown.Menu>
  );
}

export function CodeLanguageList({
  editor,
  language,
  blockKey,
}: {
  editor: LexicalEditor;
  language: string | null;
  blockKey?: NodeKey;
}) {
  const { commands } = useEditorMessages();
  return (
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
              <Check className="ms-auto size-3.5 text-accent-soft-foreground" />
            ) : null}
          </Dropdown.Item>
        );
      })}
    </Dropdown.Menu>
  );
}
