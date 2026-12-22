'use client';

import {
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  useSlashMenu,
} from 'heroui-editor';

/** Icon tiles. All four arrow keys move between them. */
export function GridSlashMenu() {
  const { items } = useSlashMenu();
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      className="flex w-84 rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <TriggerMenuList className="grid max-h-80 flex-1 grid-cols-4 gap-1 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]">
        {items.map((item) => (
          <TriggerMenuOption
            key={item.id}
            item={item}
            className="flex h-19 min-w-0 cursor-default flex-col items-center justify-center gap-1.5 rounded-xl px-1 text-center data-active:bg-default"
          >
            <item.icon aria-hidden="true" className="size-5.5" />
            <span className="line-clamp-2 text-[0.6875rem]/3.5">
              {item.label}
            </span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
