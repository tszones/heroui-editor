import { ListBox, type Selection } from '@heroui/react';
import { type CSSProperties, type RefObject, useLayoutEffect } from 'react';

import { useEditorMessages } from './editor-messages.tsx';
import type { SlashItem } from './slash-menu-items.ts';

function useScrollToOption(
  panel: RefObject<HTMLDivElement | null>,
  active?: string
) {
  useLayoutEffect(() => {
    const list = panel.current;
    if (!list || !active) return;
    const option = list.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    const bottom = option.offsetTop + option.offsetHeight;
    if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }, [panel, active]);
}

function selectedKey(keys: Selection): string | null {
  if (keys === 'all') return null;
  const [key] = keys;
  return key == null ? null : String(key);
}

function selectedItem(
  items: SlashItem[],
  activeIndex: number,
  keys: Selection
): SlashItem | undefined {
  const key = selectedKey(keys);
  return key
    ? items.find((candidate) => candidate.id === key)
    : items[activeIndex];
}

function optionClassName(active: boolean): string {
  return `min-h-0 w-full gap-2.5 rounded-md px-2 py-1.5 text-sm ${
    active
      ? 'bg-default text-default-foreground ring-1 ring-inset ring-accent/25'
      : 'text-overlay-foreground hover:bg-default/70'
  }`;
}

interface SlashMenuPanelProps {
  items: SlashItem[];
  activeIndex: number;
  panel: RefObject<HTMLDivElement | null>;
  position: CSSProperties;
  onHover: (index: number) => void;
  onSelect: (item: SlashItem) => void;
}

export function SlashMenuPanel({
  panel,
  items,
  activeIndex,
  position,
  onHover,
  onSelect,
}: SlashMenuPanelProps) {
  const messages = useEditorMessages();
  const active = items[activeIndex];
  useScrollToOption(panel, active?.id);
  return (
    <ListBox
      ref={panel}
      aria-label={messages.commands.insertBlock}
      selectionMode="single"
      selectedKeys={active ? new Set([active.id]) : new Set()}
      shouldSelectOnPressUp
      onSelectionChange={(keys) => {
        const item = selectedItem(items, activeIndex, keys);
        if (item) onSelect(item);
      }}
      onMouseDown={(event) => event.preventDefault()}
      data-editor-scroll
      data-editor-slash-menu=""
      className="fixed z-50 w-[264px] overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] [&>*+*]:mt-0"
      style={position}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <ListBox.Item
            key={item.id}
            id={item.id}
            textValue={item.label}
            onHoverStart={() => onHover(index)}
            className={optionClassName(index === activeIndex)}
          >
            <Icon className="size-4 shrink-0 text-muted" />
            <span className="flex-1">{item.label}</span>
            <span className="font-mono text-xs text-muted">{item.hint}</span>
          </ListBox.Item>
        );
      })}
    </ListBox>
  );
}
