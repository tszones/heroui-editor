import { ListBox, type Selection, useLocale } from '@heroui/react';
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { useEditorVariants } from './editor-variants.tsx';
import { hasPointerMoved } from './resting-pointer.ts';
import type { SlashItem } from './slash-menu-items.ts';

export interface MenuPanelItem {
  id: string;
  label: string;
  icon?: ReactNode;
  hint?: string;
  description?: string;
}

interface MenuPanelProps<T extends MenuPanelItem> {
  items: readonly T[];
  activeIndex: number;
  panel: RefObject<HTMLDivElement | null>;
  position: CSSProperties;
  onHover: (index: number) => void;
  onSelect: (item: T) => void;
  ariaLabel?: string;
  id?: string;
  kind?: 'slash' | 'suggestion';
  emptyContent?: ReactNode;
  pending?: boolean;
  scrollKey?: string;
  renderItem?: (item: T, active: boolean) => ReactNode;
}

type SlashPanelProps = Pick<
  MenuPanelProps<MenuPanelItem>,
  'panel' | 'position' | 'activeIndex' | 'onHover'
> & {
  items: SlashItem[];
  onSelect: (item: SlashItem) => void;
};

export function SlashMenuPanel({ items, onSelect, ...props }: SlashPanelProps) {
  const rows = items.map((item) => {
    const Icon = item.icon;
    return {
      ...item,
      icon: (
        <Icon className="heroui-editor-menu-icon size-4 shrink-0 text-muted" />
      ),
    };
  });
  return (
    <TriggerMenuPanel
      {...props}
      items={rows}
      onSelect={(row) => {
        const item = items.find((candidate) => candidate.id === row.id);
        if (item) onSelect(item);
      }}
    />
  );
}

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

function selectedItem<T extends { id: string }>(
  items: readonly T[],
  activeIndex: number,
  keys: Selection
) {
  if (keys === 'all') return undefined;
  const [key] = keys;
  return key == null
    ? items[activeIndex]
    : items.find((item) => item.id === String(key));
}

function optionClassName(active: boolean): string {
  return `min-h-0 w-full shrink-0 gap-2.5 rounded-md px-2 py-1.5 text-sm ${
    active
      ? 'bg-default text-default-foreground ring-1 ring-inset ring-focus'
      : 'text-overlay-foreground hover:bg-default/70'
  }`;
}

function optionContent(item: MenuPanelItem) {
  return (
    <>
      {item.icon}
      <span className="min-w-0 flex-1 break-words">
        {item.label}
        {item.description ? (
          <span className="block text-xs text-muted">{item.description}</span>
        ) : null}
      </span>
      {item.hint ? (
        <span
          dir="auto"
          className="heroui-editor-menu-hint font-mono text-xs text-muted"
        >
          {item.hint}
        </span>
      ) : null}
    </>
  );
}

function menuOption<T extends MenuPanelItem>(
  item: T,
  index: number,
  props: MenuPanelProps<T>
) {
  const { id, activeIndex, renderItem } = props;
  const active = index === activeIndex;
  return (
    <ListBox.Item
      key={item.id}
      id={item.id}
      textValue={item.label}
      ref={
        id
          ? (element) => {
              element?.setAttribute('id', `${id}-option-${index}`);
              element?.setAttribute('tabindex', '-1');
            }
          : undefined
      }
      className={optionClassName(active)}
    >
      {renderItem ? renderItem(item, active) : optionContent(item)}
    </ListBox.Item>
  );
}

export function TriggerMenuPanel<T extends MenuPanelItem>(
  props: MenuPanelProps<T>
) {
  const { panel, items, activeIndex, id, pending } = props;
  const messages = useEditorMessages();
  const variants = useEditorVariants();
  const { direction } = useLocale();
  const slashVariant =
    props.kind === 'slash' || !id ? variants.slashMenu : undefined;
  const active = items[activeIndex];
  useScrollToOption(
    panel,
    active ? `${active.id}:${props.scrollKey ?? ''}` : undefined
  );
  return (
    <ListBox
      ref={(element) => {
        panel.current = element;
        if (id) element?.setAttribute('tabindex', '-1');
      }}
      id={id}
      dir={direction}
      aria-label={props.ariaLabel ?? messages.commands.insertBlock}
      aria-busy={pending || undefined}
      renderEmptyState={() =>
        pending
          ? null
          : (props.emptyContent ?? (id ? messages.writing.noResults : null))
      }
      selectionMode="single"
      selectedKeys={active ? new Set([active.id]) : new Set()}
      shouldSelectOnPressUp
      onSelectionChange={(keys) => {
        const item = selectedItem(items, activeIndex, keys);
        if (item) props.onSelect(item);
      }}
      onMouseDown={(event) => event.preventDefault()}
      // Hovering would also count options that scroll under a resting pointer.
      onPointerMove={({ target, currentTarget, nativeEvent }) => {
        if (!hasPointerMoved(nativeEvent)) return;
        const option = (target as Element).closest('[role="option"]');
        const options = currentTarget.querySelectorAll('[role="option"]');
        const index = option ? [...options].indexOf(option) : -1;
        if (index >= 0 && index !== activeIndex) props.onHover(index);
      }}
      data-editor-scroll
      data-editor-overlay=""
      data-editor-slash-menu={props.kind === 'slash' || !id ? '' : undefined}
      data-editor-variant-slash-menu={slashVariant}
      data-editor-suggestion-menu={
        id && props.kind !== 'slash' ? '' : undefined
      }
      data-editor-menu-kind={props.kind ?? (id ? 'custom' : 'slash')}
      className="fixed z-50 w-[264px] max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] [&>*+*]:mt-0"
      style={props.position}
    >
      {items.map((item, index) => menuOption(item, index, props))}
    </ListBox>
  );
}
