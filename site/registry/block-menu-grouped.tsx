'use client';

import { Button, Dropdown, Header, Label } from '@heroui/react';
import {
  type BlockTypeOption,
  useBlockTypes,
  useEditorMessages,
} from 'heroui-editor';
import { Check, ChevronDown } from 'lucide-react';

// Headings 5 and 6 open from "More headings".
const types = [
  'paragraph',
  'quote',
  'code',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'bullet',
  'number',
  'check',
] as const;
const nested = new Set<string>(['h4', 'h5', 'h6']);

function Item({ id, label, icon: Icon, isActive }: BlockTypeOption) {
  return (
    <Dropdown.Item
      id={id}
      textValue={label}
      className="min-h-8 rounded-md py-1"
    >
      <Icon aria-hidden="true" className="size-4 text-muted" />
      <Label className="font-normal">{label}</Label>
      {isActive ? (
        <Check aria-hidden="true" className="ms-auto size-4" />
      ) : null}
    </Dropdown.Item>
  );
}

/** Named groups, with the smaller headings in a submenu. */
export function BlockMenuGroupedPanel() {
  const { commands } = useEditorMessages();
  const { apply, options } = useBlockTypes(types);
  const choose = (key: string | number) => apply(String(key));
  const main = options.filter(({ id }) => !nested.has(id));
  const more = options.filter(({ id }) => nested.has(id));
  const groups = [
    ['text', commands.textBlocks],
    ['heading', commands.headings],
    ['list', commands.lists],
  ] as const;
  return (
    <Dropdown.Menu
      aria-label={commands.blockType}
      className="w-52 gap-2 py-2"
      onAction={choose}
    >
      {groups.map(([group, title]) => (
        <Dropdown.Section key={group} aria-label={title}>
          <Header className="px-2 pb-1 text-xs text-muted">{title}</Header>
          {main
            .filter((option) => option.group === group)
            .map((option) => (
              <Item key={option.id} {...option} />
            ))}
          {group === 'heading' ? (
            <Dropdown.SubmenuTrigger>
              <Dropdown.Item
                id="more"
                textValue={commands.moreHeadings}
                className="min-h-8 rounded-md py-1 ps-9"
              >
                <Label className="font-normal">{commands.moreHeadings}</Label>
                <Dropdown.SubmenuIndicator />
              </Dropdown.Item>
              <Dropdown.Popover data-editor-overlay="">
                <Dropdown.Menu
                  aria-label={commands.moreHeadings}
                  className="w-44 gap-0"
                  onAction={choose}
                >
                  {more.map((option) => (
                    <Item key={option.id} {...option} />
                  ))}
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown.SubmenuTrigger>
          ) : null}
        </Dropdown.Section>
      ))}
    </Dropdown.Menu>
  );
}

export function BlockMenuGrouped() {
  const { commands } = useEditorMessages();
  const { isDisabled, label } = useBlockTypes(types);
  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        isDisabled={isDisabled}
        aria-label={`${commands.blockType}: ${label}`}
        className="h-8 gap-1 rounded-md px-2"
      >
        {label}
        <ChevronDown aria-hidden="true" className="text-muted" />
      </Button>
      <Dropdown.Popover data-editor-overlay="" placement="bottom start">
        <BlockMenuGroupedPanel />
      </Dropdown.Popover>
    </Dropdown>
  );
}
