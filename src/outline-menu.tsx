import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { ListTree } from 'lucide-react';
import { useState } from 'react';

import { jumpToHeading } from './outline.ts';
import { useOutline } from './use-outline.ts';

/** Heading list for long documents; the jump keeps the caret usable. */
export function OutlineMenu({ editor }: { editor: LexicalEditor }) {
  const entries = useOutline(editor);
  const [open, setOpen] = useState(false);

  return (
    <Dropdown isOpen={open} onOpenChange={setOpen}>
      <Button
        isIconOnly
        aria-label="Outline"
        size="sm"
        variant="ghost"
        className="size-6 min-w-6 rounded-md"
        isDisabled={entries.length === 0}
      >
        <ListTree className="size-4" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label="Document outline"
          onAction={(key) => {
            jumpToHeading(editor, String(key));
            setOpen(false);
          }}
        >
          {entries.map((entry) => (
            <Dropdown.Item
              key={entry.key}
              id={entry.key}
              textValue={entry.text || 'Untitled heading'}
            >
              <span
                aria-hidden
                className="w-3 shrink-0 text-[0.6875rem] text-muted"
              >
                {entry.level}
              </span>
              <Label className="truncate">
                {entry.text || 'Untitled heading'}
              </Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
