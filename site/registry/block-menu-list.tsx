'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import { useBlockTypes, useEditorMessages } from 'heroui-editor';
import { Check, ChevronDown } from 'lucide-react';

/** One line per block type: icon, name and shortcut. */
export function BlockMenuListPanel() {
  const { commands } = useEditorMessages();
  const { apply, options } = useBlockTypes();
  return (
    <Dropdown.Menu
      aria-label={commands.blockType}
      className="w-60 gap-0 p-1.5"
      selectionMode="single"
      selectedKeys={options.filter((o) => o.isActive).map((o) => o.id)}
      onAction={(key) => apply(String(key))}
    >
      {options.map(({ id, icon: Icon, label, shortcut, isActive }) => (
        <Dropdown.Item
          key={id}
          id={id}
          textValue={label}
          className="min-h-8 gap-2.5 rounded-md py-1"
        >
          <Check
            aria-hidden="true"
            className={isActive ? 'size-3.5' : 'invisible size-3.5'}
          />
          <Icon aria-hidden="true" className="size-4 text-muted" />
          <Label className="font-normal">{label}</Label>
          <kbd dir="ltr" className="ms-auto font-sans text-xs text-muted">
            {shortcut}
          </kbd>
        </Dropdown.Item>
      ))}
    </Dropdown.Menu>
  );
}

export function BlockMenuList() {
  const { commands } = useEditorMessages();
  const { current, isDisabled, isMixed, label } = useBlockTypes();
  const Icon = current.icon;
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        aria-label={`${commands.blockType}: ${label}`}
        className="h-8 w-36 gap-2 rounded-md px-2"
      >
        {isMixed ? null : <Icon aria-hidden="true" />}
        <span className="flex-1 truncate text-start">{label}</span>
        <ChevronDown aria-hidden="true" className="text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <BlockMenuListPanel />
      </Dropdown.Popover>
    </Dropdown>
  );
}
