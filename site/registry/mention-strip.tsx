'use client';

import { Avatar } from '@heroui/react';
import {
  MentionMenu,
  type MentionSearch,
  type MentionTarget,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from 'heroui-editor';

/** Replace this with your own people, or pass `search`. */
const people: MentionTarget[] = [
  { id: 'mina', name: 'Mina Park' },
  { id: 'leo', name: 'Leo Martin' },
  { id: 'aiko', name: 'Aiko Sato' },
  { id: 'sam', name: 'Sam Rivera' },
  { id: 'noor', name: 'Noor Haddad' },
  { id: 'jonas', name: 'Jonas Weber' },
];

const searchPeople: MentionSearch = (query) =>
  people.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()));

/** Faces in a row along the bottom, above the keyboard of a phone. */
export function MentionStrip({
  search = searchPeople,
}: {
  search?: MentionSearch;
}) {
  return (
    <MentionMenu search={search}>
      {({ items }) => (
        <TriggerMenuPopover
          placement="bottom"
          data-editor-overlay=""
          className="w-(--slash-menu-width) rounded-3xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
        >
          <TriggerMenuList className="flex gap-1 overflow-x-auto p-2 outline-none [scrollbar-width:none]">
            {items.map((person) => (
              <TriggerMenuOption
                key={person.id}
                item={person}
                className="flex w-18 shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-xs data-active:bg-default"
              >
                <Avatar className="size-11 text-base">
                  <Avatar.Image alt="" src={person.image} />
                  <Avatar.Fallback className="in-data-active:bg-surface">
                    {person.name.slice(0, 1)}
                  </Avatar.Fallback>
                </Avatar>
                <span className="w-full truncate text-center">
                  {person.name.split(' ')[0]}
                </span>
              </TriggerMenuOption>
            ))}
          </TriggerMenuList>
        </TriggerMenuPopover>
      )}
    </MentionMenu>
  );
}
