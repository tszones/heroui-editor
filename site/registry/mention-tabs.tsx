'use client';

import { ToggleButton } from '@heroui/react';
import {
  MentionMenu,
  type MentionMenuState,
  type MentionSearch,
  type MentionTarget,
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
} from 'heroui-editor';
import { CalendarDays, FileText, UserRound } from 'lucide-react';
import { useState } from 'react';

/** One tab per `group`. Replace the names and the items with your own. */
const kinds = [
  { id: 'people', icon: UserRound },
  { id: 'pages', icon: FileText },
  { id: 'dates', icon: CalendarDays },
];
const names: Record<string, string> = {
  people: 'People',
  pages: 'Pages',
  dates: 'Dates',
};

const targets: MentionTarget[] = [
  { id: 'mina', name: 'Mina Park', detail: 'Design', group: 'people' },
  { id: 'leo', name: 'Leo Martin', detail: 'Engineering', group: 'people' },
  { id: 'aiko', name: 'Aiko Sato', detail: 'Research', group: 'people' },
  { id: 'roadmap', name: 'Roadmap', detail: 'Product', group: 'pages' },
  { id: 'notes', name: 'Meeting notes', detail: 'Team', group: 'pages' },
  { id: 'launch', name: 'Launch plan', detail: 'Product', group: 'pages' },
  { id: 'today', name: 'Today', group: 'dates' },
  { id: 'tomorrow', name: 'Tomorrow', group: 'dates' },
  { id: 'next-week', name: 'Next week', group: 'dates' },
];

const searchTargets: MentionSearch = (query) =>
  targets.filter(({ name }) =>
    name.toLowerCase().includes(query.toLowerCase())
  );

function Tabs({
  items,
  labels,
}: MentionMenuState & { labels: Record<string, string> }) {
  const [selected, setSelected] = useState(kinds[0].id);
  const inKind = (id: string) => items.filter(({ group }) => group === id);
  // Typing moves on to the first kind with a match.
  const current =
    [selected, ...kinds.map(({ id }) => id)].find(
      (id) => inKind(id).length > 0
    ) ?? selected;
  const filled = kinds.filter(({ id }) => inKind(id).length > 0);
  const step = (by: number) => {
    const index = filled.findIndex(({ id }) => id === current) + by;
    setSelected(filled[(index + filled.length) % filled.length].id);
  };
  const Icon = kinds.find(({ id }) => id === current)?.icon ?? UserRound;
  return (
    <TriggerMenuPopover
      onStep={step}
      data-editor-overlay=""
      className="flex w-80 flex-col overflow-hidden rounded-2xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <div className="flex gap-1 border-b border-separator p-1.5">
        {kinds.map(({ id }) => (
          <ToggleButton
            key={id}
            size="sm"
            variant="ghost"
            excludeFromTabOrder
            className="flex-1 rounded-lg data-[selected=true]:bg-default data-[selected=true]:text-foreground pointer-coarse:h-10"
            isDisabled={inKind(id).length === 0}
            isSelected={id === current}
            onPress={() => setSelected(id)}
          >
            {labels[id]}
            <span className="text-xs text-muted tabular-nums">
              {inKind(id).length}
            </span>
          </ToggleButton>
        ))}
      </div>
      <TriggerMenuList className="max-h-60 overflow-y-auto p-1.5 outline-none [scrollbar-width:thin]">
        {inKind(current).map((target) => (
          <TriggerMenuOption
            key={target.id}
            item={target}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-sm data-active:bg-default"
          >
            <Icon aria-hidden="true" className="size-4 shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{target.name}</span>
              {target.detail ? (
                <span className="block truncate text-xs text-muted">
                  {target.detail}
                </span>
              ) : null}
            </span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}

/** People, pages and dates in one menu. Left and right change the kind. */
export function MentionTabs({
  search = searchTargets,
  labels = names,
}: {
  search?: MentionSearch;
  labels?: Record<string, string>;
}) {
  return (
    <MentionMenu search={search}>
      {(menu) => <Tabs {...menu} labels={labels} />}
    </MentionMenu>
  );
}
