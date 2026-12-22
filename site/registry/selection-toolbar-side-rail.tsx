'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import {
  EditorToggleButton,
  SelectionCommentButton,
  SelectionLinkButton,
  SelectionToolbar,
  useBlockTypes,
  useEditorMessages,
  useTextColors,
} from 'heroui-editor';
import { Bold, Check, Code, Italic, Palette, Underline } from 'lucide-react';
import type { ReactNode } from 'react';

const formats = [
  ['bold', Bold],
  ['italic', Italic],
  ['underline', Underline],
  ['code', Code],
] as const;

function BlockMenu() {
  const { commands } = useEditorMessages();
  const { apply, current, isMixed, label, options } = useBlockTypes();
  const Icon = current.icon;
  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={`${commands.blockType}: ${label}`}
        className="size-8 min-w-8 rounded-full bg-default"
      >
        {isMixed ? '–' : <Icon aria-hidden="true" />}
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="start top">
        <Dropdown.Menu
          aria-label={commands.blockType}
          className="gap-0"
          onAction={(key) => apply(String(key))}
        >
          {options.map(({ id, icon: ItemIcon, label: name, isActive }) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={name}
              className="min-h-8 rounded-md py-1"
            >
              <ItemIcon aria-hidden="true" className="size-4 text-muted" />
              <Label className="font-normal">{name}</Label>
              {isActive ? (
                <Check aria-hidden="true" className="ms-auto size-4" />
              ) : null}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function ColorMenu() {
  const { writing } = useEditorMessages();
  const { color, setColor, textOptions } = useTextColors();
  return (
    <Dropdown>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={writing.textColor}
        className="size-8 min-w-8 rounded-full"
      >
        <Palette aria-hidden="true" style={{ color: color || undefined }} />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="start">
        <Dropdown.Menu
          aria-label={writing.textColor}
          className="gap-0"
          onAction={(key) => setColor(key === 'default' ? '' : String(key))}
        >
          {textOptions.map(({ value, label, isActive }) => (
            <Dropdown.Item
              key={value || 'default'}
              id={value || 'default'}
              textValue={label}
              className="min-h-8 rounded-md py-1"
            >
              <span
                aria-hidden="true"
                className="size-3.5 rounded-full"
                style={{ background: value || 'var(--foreground)' }}
              />
              <Label className="font-normal">{label}</Label>
              {isActive ? (
                <Check aria-hidden="true" className="ms-auto size-4" />
              ) : null}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/** Stands beside the page, so the lines around the selection stay readable. */
export function SideRailSelectionToolbar({ start }: { start?: ReactNode }) {
  return (
    <SelectionToolbar
      data-editor-overlay=""
      placement="side"
      aria-orientation="vertical"
      className="rounded-3xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
    >
      {({ can }) => (
        <div className="flex flex-col items-center gap-0.5 [&_button]:rounded-full">
          {start}
          {can.block ? <BlockMenu /> : null}
          {can.inline
            ? formats.map(([command, Icon]) => (
                <EditorToggleButton key={command} command={command}>
                  <Icon aria-hidden="true" className="size-4" />
                </EditorToggleButton>
              ))
            : null}
          {can.color ? <ColorMenu /> : null}
          <SelectionLinkButton />
          <SelectionCommentButton />
        </div>
      )}
    </SelectionToolbar>
  );
}
