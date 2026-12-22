'use client';

import {
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  useSlashMenu,
} from 'heroui-editor';

/** One plain list: icon and name, nothing else. */
export function ListSlashMenu() {
  const { items } = useSlashMenu();
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      className="flex w-52 rounded-lg border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <TriggerMenuList className="max-h-72 flex-1 overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin]">
        {items.map((item) => (
          <TriggerMenuOption
            key={item.id}
            item={item}
            className="flex min-h-7.5 cursor-default items-center gap-2 rounded-md px-2 text-sm data-active:bg-default pointer-coarse:min-h-10"
          >
            <item.icon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted"
            />
            <span className="truncate">{item.label}</span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
