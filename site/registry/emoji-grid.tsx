'use client';

import {
  EmojiMenu,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  TriggerMenuSection,
} from 'heroui-editor';

/** Every emoji by kind. The arrow keys move through the grid. */
export function EmojiGrid() {
  return (
    <EmojiMenu>
      {({ active, groups }) => (
        <TriggerMenuPopover
          data-editor-overlay=""
          className="flex w-76 flex-col overflow-hidden rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
        >
          <TriggerMenuList className="max-h-64 min-h-0 overflow-y-auto px-2 pb-2 outline-none [scrollbar-width:thin]">
            {groups.map((group) => (
              <TriggerMenuSection
                key={group.id}
                label={group.label}
                labelClassName="col-span-full px-1.5 pt-2.5 pb-1 text-xs font-medium text-muted"
                className="grid grid-cols-7"
              >
                {group.items.map((item) => (
                  <TriggerMenuOption
                    key={item.id}
                    item={item}
                    aria-label={item.name}
                    className="grid aspect-square cursor-pointer place-items-center rounded-lg text-xl data-active:bg-default"
                  >
                    {item.id}
                  </TriggerMenuOption>
                ))}
              </TriggerMenuSection>
            ))}
          </TriggerMenuList>
          <div className="flex h-11 shrink-0 items-center gap-2.5 border-t border-separator px-3.5 text-sm">
            <span className="text-xl">{active?.id}</span>
            <span className="truncate font-medium">{active?.name}</span>
          </div>
        </TriggerMenuPopover>
      )}
    </EmojiMenu>
  );
}
