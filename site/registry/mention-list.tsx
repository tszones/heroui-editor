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
  { id: 'mina', name: 'Mina Park', detail: 'Design' },
  { id: 'leo', name: 'Leo Martin', detail: 'Engineering' },
  { id: 'aiko', name: 'Aiko Sato', detail: 'Research' },
  { id: 'sam', name: 'Sam Rivera', detail: 'Marketing' },
  { id: 'noor', name: 'Noor Haddad', detail: 'Support' },
];

const searchPeople: MentionSearch = (query) =>
  people.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()));

/** People with a picture and their team, right at the caret. */
export function MentionList({
  search = searchPeople,
}: {
  search?: MentionSearch;
}) {
  return (
    <MentionMenu search={search}>
      {({ items }) => (
        <TriggerMenuPopover
          data-editor-overlay=""
          className="w-72 rounded-2xl border border-separator bg-overlay p-1.5 text-overlay-foreground shadow-overlay"
        >
          <TriggerMenuList className="max-h-72 overflow-y-auto outline-none [scrollbar-width:thin]">
            {items.map((person) => (
              <TriggerMenuOption
                key={person.id}
                item={person}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2 text-sm data-active:bg-default"
              >
                <Avatar size="sm" className="size-7 shrink-0 text-xs">
                  <Avatar.Image alt="" src={person.image} />
                  <Avatar.Fallback className="in-data-active:bg-surface">
                    {person.name.slice(0, 1)}
                  </Avatar.Fallback>
                </Avatar>
                <span className="min-w-0 flex-1 truncate font-medium">
                  {person.name}
                </span>
                <span className="shrink-0 text-xs text-muted">
                  {person.detail}
                </span>
              </TriggerMenuOption>
            ))}
          </TriggerMenuList>
        </TriggerMenuPopover>
      )}
    </MentionMenu>
  );
}
