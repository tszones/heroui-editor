import type {
  MenuOption,
  MenuRenderFn,
} from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { createPortal } from 'react-dom';
import type { Suggestion } from './suggestions.ts';

type SuggestionOption = MenuOption & {
  item: Suggestion;
};

export function renderSuggestionMenu({
  direction,
  writingLabel,
}: {
  direction: 'ltr' | 'rtl';
  writingLabel: string;
}) {
  const render: MenuRenderFn<SuggestionOption> = (anchor, menu) => {
    const container = anchor.current;
    if (container) {
      const open = menu.options.length > 0;
      container.hidden = !open;
      container.toggleAttribute('aria-hidden', !open);
      if (open) container.setAttribute('role', 'listbox');
      else container.removeAttribute('role');
    }
    if (!container || !menu.options.length) return null;
    return createPortal(
      <fieldset
        dir={direction}
        aria-label={writingLabel}
        className="max-h-56 w-56 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))]"
      >
        {menu.options.map((option, index) => (
          <button
            type="button"
            tabIndex={-1}
            key={option.key}
            ref={(element) => option.setRefElement(element)}
            role="option"
            id={'typeahead-item-' + index}
            aria-selected={menu.selectedIndex === index}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm text-overlay-foreground aria-selected:bg-default aria-selected:text-default-foreground"
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => menu.setHighlightedIndex(index)}
            onClick={() => menu.selectOptionAndCleanUp(option)}
          >
            {option.item.label.startsWith(':') ? option.item.text : null}
            <span className="truncate">{option.item.label}</span>
          </button>
        ))}
      </fieldset>,
      container
    );
  };
  return render;
}
