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
  useScrollToOption(panel, items[activeIndex]?.id);
  return (
    <div
      ref={panel}
      role="listbox"
      data-editor-scroll
      aria-label={messages.commands.insertBlock}
      data-editor-slash-menu=""
      className="fixed z-50 w-[264px] overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))]"
      style={position}
    >
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHover(index)}
            onClick={() => onSelect(item)}
            className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-start text-sm ${
              index === activeIndex
                ? 'bg-default text-default-foreground ring-1 ring-inset ring-accent/25'
                : 'text-overlay-foreground hover:bg-default/70'
            }`}
          >
            <Icon className="size-4 shrink-0 text-muted" />
            <span className="flex-1">{item.label}</span>
            <span className="font-mono text-xs text-muted">{item.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
