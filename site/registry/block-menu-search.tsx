'use client';

import {
  Autocomplete,
  Button,
  Dropdown,
  Label,
  SearchField,
  useFilter,
} from '@heroui/react';
import { useBlockTypes, useEditorMessages } from 'heroui-editor';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

/** Type to filter by name, English name or Markdown marker, then press Enter. */
export function BlockMenuSearchPanel({ autoFocus }: { autoFocus?: boolean }) {
  const { commands, writing } = useEditorMessages();
  const { apply, options } = useBlockTypes();
  const { contains } = useFilter({ sensitivity: 'base' });
  return (
    <div className="w-64">
      <Autocomplete.Filter filter={contains}>
        <SearchField
          aria-label={commands.searchBlocks}
          autoFocus={autoFocus}
          className="border-b border-separator p-1.5"
        >
          <SearchField.Group className="h-8 rounded-md border-0 bg-transparent shadow-none">
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={commands.searchBlocks} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <Dropdown.Menu
          aria-label={commands.blockType}
          className="max-h-[min(24rem,60vh)] w-full gap-0 overflow-y-auto"
          selectionMode="single"
          selectedKeys={options.filter((o) => o.isActive).map((o) => o.id)}
          onAction={(key) => apply(String(key))}
          renderEmptyState={() => (
            <p className="px-2 py-3 text-sm text-muted">{writing.noResults}</p>
          )}
        >
          {options.map(({ id, icon: Icon, label, name, hint, isActive }) => (
            <Dropdown.Item
              key={id}
              id={id}
              textValue={`${label} ${name} ${hint ?? ''}`}
              className="min-h-8 gap-2.5 rounded-md py-1 data-[focused=true]:bg-default"
            >
              <Icon aria-hidden="true" className="size-4 text-muted" />
              <Label className={isActive ? 'font-semibold' : 'font-normal'}>
                {label}
              </Label>
              <code className="ms-auto text-xs text-muted">{hint}</code>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Autocomplete.Filter>
    </div>
  );
}

export function BlockMenuSearch() {
  const { commands } = useEditorMessages();
  const { isDisabled, label } = useBlockTypes();
  const [isOpen, setOpen] = useState(false);
  return (
    <Dropdown isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        aria-label={`${commands.blockType}: ${label}`}
        className="h-8 w-32 gap-1 rounded-md bg-default px-2.5"
      >
        <span className="flex-1 truncate text-start">{label}</span>
        <ChevronDown aria-hidden="true" className="text-muted" />
      </Button>
      <Dropdown.Popover
        data-editor-overlay=""
        placement="bottom start"
        className="overflow-hidden"
      >
        {/* The search field would keep Escape for itself. */}
        <div
          onKeyDownCapture={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
        >
          <BlockMenuSearchPanel autoFocus />
        </div>
      </Dropdown.Popover>
    </Dropdown>
  );
}
