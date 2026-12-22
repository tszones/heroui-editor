'use client';

import { Button, Dropdown, Label } from '@heroui/react';
import { useBlockTypes, useEditorMessages } from 'heroui-editor';
import { ChevronsUpDown } from 'lucide-react';

const styles = [
  'paragraph',
  'h1',
  'h2',
  'h3',
  'h4',
  'quote',
  'pullQuote',
  'code',
] as const;

// Match these to the headings in your document.
const samples: Record<string, string> = {
  h1: 'text-[1.75rem]/9 font-bold tracking-tight',
  h2: 'text-[1.375rem]/8 font-semibold tracking-tight',
  h3: 'text-lg/7 font-semibold',
  h4: 'text-base/6 font-semibold',
  quote: 'border-s-2 border-foreground ps-2.5',
  pullQuote: 'border-y border-border py-1 text-base font-medium',
  code: 'rounded-sm bg-default px-1.5 font-mono text-[0.8125rem]/6',
};

/** Text styles only, each set the way it will look. Lists stay elsewhere. */
export function BlockMenuPreviewPanel() {
  const { commands } = useEditorMessages();
  const { apply, options } = useBlockTypes(styles);
  return (
    <Dropdown.Menu
      aria-label={commands.blockType}
      className="w-60 gap-0 p-1.5"
      selectionMode="single"
      selectedKeys={options.filter((o) => o.isActive).map((o) => o.id)}
      onAction={(key) => apply(String(key))}
    >
      {options.map(({ id, label, isActive }) => (
        <Dropdown.Item
          key={id}
          id={id}
          textValue={label}
          className="min-h-0 rounded-md px-3 py-1"
        >
          {isActive ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-accent"
            />
          ) : null}
          <Label className={samples[id] ?? 'text-sm/6 font-normal'}>
            {label}
          </Label>
        </Dropdown.Item>
      ))}
    </Dropdown.Menu>
  );
}

export function BlockMenuPreview() {
  const { commands } = useEditorMessages();
  const { isDisabled, label } = useBlockTypes();
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        aria-label={`${commands.blockType}: ${label}`}
        className="h-8 w-32 gap-1 rounded-md px-2"
      >
        <span className="flex-1 truncate text-start">{label}</span>
        <ChevronsUpDown aria-hidden="true" className="text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <BlockMenuPreviewPanel />
      </Dropdown.Popover>
    </Dropdown>
  );
}
