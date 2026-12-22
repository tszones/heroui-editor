'use client';

import { Button, ListBox, Popover } from '@heroui/react';
import { useBlockTypes, useEditorMessages } from 'heroui-editor';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

/** Tiles in rows of four. Arrow keys move in both directions. */
export function BlockMenuGridPanel({
  autoFocus,
  onDone,
}: {
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const { commands } = useEditorMessages();
  const { apply, options } = useBlockTypes();
  return (
    <ListBox
      aria-label={commands.blockType}
      autoFocus={autoFocus}
      escapeKeyBehavior="none"
      layout="grid"
      selectionMode="single"
      className="grid w-76 grid-cols-4 gap-1 p-1.5"
      selectedKeys={options.filter((o) => o.isActive).map((o) => o.id)}
      onSelectionChange={(keys) => {
        const [key] = keys;
        if (key) apply(String(key));
        onDone?.();
      }}
    >
      {options.map(({ id, icon: Icon, label }) => (
        <ListBox.Item
          key={id}
          id={id}
          textValue={label}
          className="mt-0! h-17 flex-col justify-center gap-1.5 rounded-lg px-1 text-center data-[selected=true]:bg-accent-soft data-[selected=true]:text-accent-soft-foreground"
        >
          <Icon aria-hidden="true" className="size-5" />
          <span className="w-full text-[0.6875rem]/3.5">{label}</span>
        </ListBox.Item>
      ))}
    </ListBox>
  );
}

export function BlockMenuGrid() {
  const { commands } = useEditorMessages();
  const { current, isDisabled, isMixed, label } = useBlockTypes();
  const [isOpen, setOpen] = useState(false);
  const Icon = current.icon;
  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        aria-label={`${commands.blockType}: ${label}`}
        className="h-8 gap-1 rounded-md px-2"
      >
        {isMixed ? label : <Icon aria-hidden="true" />}
        <ChevronDown aria-hidden="true" className="text-muted" />
      </Button>
      <Popover.Content
        data-editor-overlay=""
        placement="bottom start"
        className="rounded-xl"
      >
        <Popover.Dialog aria-label={commands.blockType} className="p-0">
          <BlockMenuGridPanel autoFocus onDone={() => setOpen(false)} />
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
