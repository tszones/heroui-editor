import { ListBox, type Selection } from '@heroui/react';
import type {
  MenuOption,
  MenuRenderFn,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { createPortal } from 'react-dom';
import type { Suggestion } from './suggestions.ts';

type SuggestionOption = MenuOption & {
  item: Suggestion;
};

function selectedKey(keys: Selection): string | null {
  if (keys === 'all') return null;
  const [key] = keys;
  return key == null ? null : String(key);
}

function syncContainer(container: HTMLElement, open: boolean) {
  container.hidden = !open;
  container.toggleAttribute('aria-hidden', !open);
  container.removeAttribute('role');
}

function selectOption(
  menu: {
    options: readonly SuggestionOption[];
    selectedIndex: number | null;
    selectOptionAndCleanUp: (option: SuggestionOption) => void;
  },
  keys: Selection
) {
  const key = selectedKey(keys);
  const index = key
    ? menu.options.findIndex((option) => String(option.key) === key)
    : menu.selectedIndex;
  const option = index !== null && index >= 0 ? menu.options[index] : undefined;
  if (option) menu.selectOptionAndCleanUp(option);
}

export function renderSuggestionMenu({
  direction,
  writingLabel,
}: {
  direction: 'ltr' | 'rtl';
  writingLabel: string;
}) {
  const render: MenuRenderFn<SuggestionOption> = (anchor, menu) => {
    const container = anchor.current;
    const open = menu.options.length > 0;
    if (container) syncContainer(container, open);
    if (!container || !open) return null;
    const selected =
      menu.selectedIndex !== null ? menu.options[menu.selectedIndex] : null;
    return createPortal(
      <ListBox
        dir={direction}
        aria-label={writingLabel}
        selectionMode="single"
        selectedKeys={selected ? new Set([selected.key]) : new Set()}
        shouldSelectOnPressUp
        onSelectionChange={(keys) => selectOption(menu, keys)}
        onMouseDown={(event) => event.preventDefault()}
        className="static max-h-56 w-56 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] [&>*+*]:mt-0"
      >
        {menu.options.map((option, index) => (
          <ListBox.Item
            key={option.key}
            id={option.key}
            textValue={option.item.label}
            ref={(element) => {
              option.setRefElement(element);
              element?.setAttribute('id', `typeahead-item-${index}`);
            }}
            onHoverStart={() => menu.setHighlightedIndex(index)}
            className="min-h-0 w-full gap-2 rounded-md px-2 py-1.5 text-sm text-overlay-foreground aria-selected:bg-default aria-selected:text-default-foreground"
          >
            {option.item.label.startsWith(':') ? option.item.text : null}
            <span className="truncate">{option.item.label}</span>
          </ListBox.Item>
        ))}
      </ListBox>,
      container
    );
  };
  return render;
}
