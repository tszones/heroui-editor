import type { LexicalEditor } from 'lexical';
import { isValidElement } from 'react';
import { runCommand } from './command-context.ts';
import type { TriggerDefinition, TriggerItem } from './define-command.ts';
import type { LocalizedText } from './localized-text.ts';
import type {
  SuggestionMenuDefinition,
  SuggestionMenuItem,
} from './trigger-menu-types.ts';

/** A trigger from `extensions`, in the form the menu component takes. */
export function triggerMenu(
  editor: LexicalEditor,
  definition: TriggerDefinition,
  text: (value: LocalizedText) => string
): SuggestionMenuDefinition {
  const { label, items, renderItem, emptyContent } = definition;
  const sources = new WeakMap<SuggestionMenuItem, TriggerItem>();
  const toRow = (item: TriggerItem): SuggestionMenuItem => {
    const row: SuggestionMenuItem = {
      title: item.title,
      description: item.description,
      icon: item.icon ? (
        <item.icon className="size-4 shrink-0 text-muted" />
      ) : undefined,
      command: () => runCommand(editor, item),
    };
    sources.set(row, item);
    return row;
  };
  return {
    trigger: definition.trigger,
    startOfLine: definition.startOfLine,
    allowSpaces: definition.allowSpaces,
    allowedPrefixes: definition.allowedPrefixes,
    ariaLabel: text(label),
    items: async (request) => (await items(request)).map(toRow),
    emptyContent:
      emptyContent === undefined || isValidElement(emptyContent)
        ? emptyContent
        : text(emptyContent),
    renderItem:
      renderItem &&
      (({ item, query, active }) => {
        const source = sources.get(item);
        return source && renderItem({ item: source, query, isActive: active });
      }),
  };
}
