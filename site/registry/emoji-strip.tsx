'use client';

import {
  EmojiMenu,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from 'heroui-editor';

const LIMIT = 24;

/** One line of emoji. Left and right move along it. */
export function EmojiStrip() {
  return (
    <EmojiMenu>
      {({ groups }) => (
        <TriggerMenuPopover
          data-editor-overlay=""
          className="rounded-full border border-separator bg-overlay text-overlay-foreground shadow-overlay"
        >
          <TriggerMenuList className="flex max-w-80 overflow-x-auto rounded-full p-1 outline-none [scrollbar-width:none]">
            {groups
              .flatMap(({ id, items }) => items.map((item) => ({ id, item })))
              .slice(0, LIMIT)
              .map(({ id, item }) => (
                <TriggerMenuOption
                  key={`${id}-${item.id}`}
                  item={item}
                  aria-label={item.name}
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-2xl transition-transform data-active:scale-110 data-active:bg-default motion-reduce:transition-none"
                >
                  {item.id}
                </TriggerMenuOption>
              ))}
          </TriggerMenuList>
        </TriggerMenuPopover>
      )}
    </EmojiMenu>
  );
}
