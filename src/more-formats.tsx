import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import {
  Check,
  Ellipsis,
  Highlighter,
  RemoveFormatting,
  Subscript,
  Superscript,
} from 'lucide-react';
import { clearInlineFormatting, toggleInlineFormat } from './block-commands.ts';
import { useEditorMessages } from './editor-messages.tsx';
import type { SelectionState } from './use-selection-state.ts';

const formats = [
  ['highlight', Highlighter],
  ['subscript', Subscript],
  ['superscript', Superscript],
] as const;

export function MoreFormats({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
}) {
  const { formats: formatMessages, moreFormats } = useEditorMessages();
  const active = formats.some(([format]) => selection[format]);
  return (
    <Dropdown>
      <Button
        isIconOnly
        aria-label={moreFormats.label}
        size="sm"
        variant={active ? 'secondary' : 'ghost'}
        className="size-8 min-w-8 rounded-md"
      >
        <Ellipsis className="size-4" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <Dropdown.Menu
          aria-label={moreFormats.label}
          onAction={(key) => {
            if (key === 'clear') return clearInlineFormatting(editor);
            const option = formats.find(([format]) => format === key);
            if (option) toggleInlineFormat(editor, option[0]);
          }}
        >
          {formats.map(([format, Icon]) => (
            <Dropdown.Item
              key={format}
              id={format}
              textValue={formatMessages[format]}
              className="rounded-md"
            >
              <Icon className="size-4 text-muted" />
              <Label>{formatMessages[format]}</Label>
              {selection[format] ? <Check className="ms-auto size-4" /> : null}
            </Dropdown.Item>
          ))}
          <Dropdown.Item
            id="clear"
            textValue={moreFormats.clear}
            className="rounded-md"
          >
            <RemoveFormatting className="size-4 text-muted" />
            <Label>{moreFormats.clear}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
