'use client';

import { Button, Dropdown, Header, Label } from '@heroui/react';
import { useEditorMessages, useTextColors } from 'heroui-editor';
import { ChevronDown } from 'lucide-react';

/** Every color by name, with a sample of how the words will look. */
export function ColorNamesPanel() {
  const { commands, writing } = useEditorMessages();
  const colors = useTextColors();
  const sections = [
    {
      id: 'text',
      label: writing.textColor,
      options: colors.textOptions,
      set: colors.setColor,
    },
    {
      id: 'marker',
      label: writing.highlightColor,
      options: colors.highlightOptions,
      set: colors.setHighlight,
    },
  ];
  return (
    <Dropdown.Menu
      aria-label={commands.color}
      className="max-h-80 w-56 overflow-y-auto p-1.5 [scrollbar-width:thin]"
    >
      {sections.map(({ id, label, options, set }) => (
        <Dropdown.Section
          key={id}
          selectionMode="single"
          selectedKeys={options
            .filter(({ isActive }) => isActive)
            .map(({ value }) => `${id}:${value}`)}
        >
          <Header>{label}</Header>
          {options.map(({ value, label: name }) => (
            <Dropdown.Item
              key={value}
              id={`${id}:${value}`}
              textValue={name}
              className="min-h-9 gap-2.5 rounded-lg py-1"
              onAction={() => set(value)}
            >
              <span
                aria-hidden="true"
                className="grid size-6 place-items-center rounded-md border border-separator text-sm font-semibold"
                style={
                  id === 'text'
                    ? { color: value || undefined }
                    : { background: value || undefined }
                }
              >
                A
              </span>
              <Label className="font-normal">{name}</Label>
              <Dropdown.ItemIndicator />
            </Dropdown.Item>
          ))}
        </Dropdown.Section>
      ))}
    </Dropdown.Menu>
  );
}

export function ColorNames() {
  const { commands } = useEditorMessages();
  const { color, highlight } = useTextColors();
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        aria-label={commands.color}
        className="h-8 min-w-0 gap-1 rounded-md px-1.5"
      >
        <span
          aria-hidden="true"
          className="rounded-sm px-1 text-sm font-semibold"
          style={{
            color: color || undefined,
            background: highlight || undefined,
          }}
        >
          A
        </span>
        <ChevronDown aria-hidden="true" className="size-3 text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <ColorNamesPanel />
      </Dropdown.Popover>
    </Dropdown>
  );
}
