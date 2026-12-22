'use client';

import {
  EmojiMenu,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from 'heroui-editor';

const LIMIT = 6;

/** The best matches with the name to type. */
export function EmojiList() {
  return (
    <EmojiMenu>
      {({ items }) => (
        <TriggerMenuPopover
          data-editor-overlay=""
          className="w-60 rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay"
        >
          <TriggerMenuList className="overflow-y-auto outline-none">
            {items.slice(0, LIMIT).map((item) => (
              <TriggerMenuOption
                key={item.id}
                item={item}
                className="flex h-9 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-sm data-active:bg-default pointer-coarse:h-11"
              >
                <span className="text-lg">{item.id}</span>
                <span dir="ltr" className="truncate font-mono text-[0.8125rem]">
                  :{item.name}
                </span>
              </TriggerMenuOption>
            ))}
          </TriggerMenuList>
        </TriggerMenuPopover>
      )}
    </EmojiMenu>
  );
}
