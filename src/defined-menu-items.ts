import type { LexicalEditor } from 'lexical';
import { useMemo } from 'react';
import { runCommand } from './command-context.ts';
import { shortcutLabel } from './command-shortcuts.ts';
import { commandsAt, triggersOf } from './defined-commands.tsx';
import { triggerMenu } from './defined-trigger-menu.tsx';
import { everyText } from './localized-text.ts';
import { nodeBlocks } from './node-blocks.ts';
import { useApplePlatform } from './platform.ts';
import type { SlashItem } from './slash-menu-items.ts';
import type { Suggestion } from './suggestions.ts';
import type { SuggestionMenuDefinition } from './trigger-menu-types.ts';
import { useInlineLanguage } from './use-inline-language.ts';
import { useLocalizedText } from './use-localized-text.ts';

/** For the slash menu and the Insert menu. */
export function useCommandItems(editor: LexicalEditor): SlashItem[] {
  const text = useLocalizedText();
  const apple = useApplePlatform();
  return useMemo(
    () =>
      commandsAt(editor, 'menu').map((command) => ({
        id: command.id,
        label: text(command.label),
        hint: command.shortcut ? shortcutLabel(command.shortcut, apple) : '',
        icon: command.icon,
        group: command.group ?? 'insert',
        isInline: command.isInline,
        aliases: [...everyText(command.label), ...(command.keywords ?? [])],
        run: () => runCommand(editor, command),
      })),
    [editor, text, apple]
  );
}

export function useTriggerMenus(
  editor: LexicalEditor
): SuggestionMenuDefinition[] {
  const text = useLocalizedText();
  return useMemo(
    () =>
      triggersOf(editor).map((definition) =>
        triggerMenu(editor, definition, text)
      ),
    [editor, text]
  );
}

/** What `defineInline` offers after `@`, such as dates. */
export function useInlineSuggestions(editor: LexicalEditor) {
  const lang = useInlineLanguage();
  return useMemo(
    () =>
      (query: string): Suggestion[] =>
        nodeBlocks(editor).flatMap(
          ({ suggest }) => suggest?.(query, lang) ?? []
        ),
    [editor, lang]
  );
}
