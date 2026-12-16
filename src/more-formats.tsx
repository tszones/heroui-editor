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
import type { SelectionState } from './use-selection-state.ts';

const formats = [
  ['highlight', 'Highlight', Highlighter],
  ['subscript', 'Subscript', Subscript],
  ['superscript', 'Superscript', Superscript],
] as const;

export function MoreFormats({
  editor,
  selection,
}: {
  editor: LexicalEditor;
  selection: SelectionState;
}) {
  const active = formats.some(([format]) => selection[format]);
  return (
    <Dropdown>
      <Button
        isIconOnly
        aria-label="More formatting"
        size="sm"
        variant={active ? 'secondary' : 'ghost'}
      >
        <Ellipsis className="size-4" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label="More formatting"
          onAction={(key) => {
            if (key === 'clear') return clearInlineFormatting(editor);
            const option = formats.find(([format]) => format === key);
            if (option) toggleInlineFormat(editor, option[0]);
          }}
        >
          {formats.map(([format, label, Icon]) => (
            <Dropdown.Item key={format} id={format} textValue={label}>
              <Icon className="size-4 text-muted" />
              <Label>{label}</Label>
              {selection[format] ? <Check className="ms-auto size-4" /> : null}
            </Dropdown.Item>
          ))}
          <Dropdown.Item id="clear" textValue="Clear formatting">
            <RemoveFormatting className="size-4 text-muted" />
            <Label>Clear formatting</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
