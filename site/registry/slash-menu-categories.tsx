'use client';

import { ToggleButton } from '@heroui/react';
import {
  TriggerMenuList,
  TriggerMenuOption,
  TriggerMenuPopover,
  useSlashMenu,
} from 'heroui-editor';
import { useState } from 'react';

/** Kinds on the left. The left and right arrows change between them. */
export function CategoriesSlashMenu() {
  const { groups } = useSlashMenu();
  const [selected, setSelected] = useState('');
  const index = Math.max(
    0,
    groups.findIndex(({ id }) => id === selected)
  );
  const group = groups[index];
  const step = (by: number) => {
    const next = groups[(index + by + groups.length) % groups.length];
    if (next) setSelected(next.id);
  };
  return (
    <TriggerMenuPopover
      data-editor-overlay=""
      onStep={step}
      className="flex h-72 w-96 overflow-hidden rounded-xl border border-separator bg-overlay text-overlay-foreground shadow-overlay"
    >
      <div className="flex w-28 shrink-0 flex-col gap-0.5 bg-default/60 p-2">
        {groups.map(({ id, label }) => (
          <ToggleButton
            key={id}
            size="sm"
            variant="ghost"
            isSelected={id === group?.id}
            excludeFromTabOrder
            className="w-full justify-start rounded-md px-2.5 font-normal data-[selected=true]:bg-overlay data-[selected=true]:text-overlay-foreground pointer-coarse:h-10"
            onPress={() => setSelected(id)}
          >
            {label}
          </ToggleButton>
        ))}
      </div>
      <TriggerMenuList className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-2 [scrollbar-width:thin]">
        {group?.items.map((item) => (
          <TriggerMenuOption
            key={item.id}
            item={item}
            className="flex min-h-11 cursor-default items-center gap-3 rounded-lg px-2 text-sm data-active:bg-default"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md border border-separator">
              <item.icon aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0 truncate">{item.label}</span>
          </TriggerMenuOption>
        ))}
      </TriggerMenuList>
    </TriggerMenuPopover>
  );
}
