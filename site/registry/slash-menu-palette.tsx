'use client';

import {
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  useEditorMessages,
  useSlashMenu,
} from 'heroui-editor';
import { Search } from 'lucide-react';

/** A command palette in the middle of the screen. It shows what you type. */
export function PaletteSlashMenu() {
  const { commands } = useEditorMessages();
  const { groups, items, query } = useSlashMenu();
  const kind = (id: string) =>
    groups.find((group) => group.id === id)?.label ?? '';
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      placement="center"
      className="flex w-[34rem] flex-col rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <p className="flex h-14 shrink-0 items-center gap-3 border-b border-separator px-4 text-lg">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
        <span className="flex min-w-0 items-center">
          <span className="truncate">{query}</span>
          <span
            aria-hidden="true"
            className="h-5 w-px shrink-0 animate-pulse bg-foreground motion-reduce:animate-none"
          />
          {query ? null : (
            <span className="ps-0.5 text-muted">{commands.searchBlocks}</span>
          )}
        </span>
      </p>
      <TriggerMenuList className="max-h-72 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]">
        {items.map((item) => (
          <TriggerMenuOption
            key={item.id}
            item={item}
            className="flex min-h-10 cursor-default items-center gap-3 rounded-lg px-3 text-[0.9375rem] data-active:bg-foreground data-active:text-background"
          >
            <item.icon aria-hidden="true" className="size-4.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            <span className="text-xs opacity-80">{kind(item.group)}</span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
