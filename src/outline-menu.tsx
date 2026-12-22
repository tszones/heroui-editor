import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { ListTree } from 'lucide-react';
import { useState } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import { jumpToHeading } from './outline.ts';
import { useOutline } from './use-outline.ts';

/** Heading list for long documents; the jump keeps the caret usable. */
export function OutlineMenu({ editor }: { editor: LexicalEditor }) {
  const { outline: labels } = useEditorMessages();
  const entries = useOutline(editor);
  const [open, setOpen] = useState(false);

  return (
    <Dropdown isOpen={open} onOpenChange={setOpen}>
      <Button
        isIconOnly
        aria-label={labels.label}
        size="sm"
        variant="ghost"
        className="size-8 min-w-8 rounded-md"
        isDisabled={entries.length === 0}
      >
        <ListTree className="size-4 rtl:-scale-x-100" />
      </Button>
      <Dropdown.Popover data-editor-overlay="">
        <Dropdown.Menu
          aria-label={labels.menuLabel}
          onAction={(key) => {
            jumpToHeading(editor, String(key));
            setOpen(false);
          }}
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
              <Label className="truncate">
                {entry.text || labels.untitled}
              </Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
