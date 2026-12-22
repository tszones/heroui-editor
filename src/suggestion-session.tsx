import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, $isTextNode } from 'lexical';
import { type ReactNode, useCallback, useMemo } from 'react';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { MenuSurfaceProvider } from './menu-surface-context.tsx';
import { claimTrigger } from './trigger-claims.ts';
import {
  $readTriggerMenuMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';
import type { SuggestionMenuItem } from './trigger-menu-types.ts';
import { useLatest } from './use-latest.ts';
import { useMenuController } from './use-menu-controller.ts';

/** Finds items for the typed text; stop work when `signal` aborts. */
export type TriggerMenuSearch<Item> = (
  query: string,
  signal: AbortSignal
) => readonly Item[] | Promise<readonly Item[]>;

export interface TriggerMenuState<Item> {
  /** Text typed after the trigger. */
  query: string;
  items: readonly Item[];
  /** Highlighted item. */
  active?: Item;
  isLoading: boolean;
  /** Puts the item in the text instead of the typed characters. */
  select: (id: string) => void;
  /** Closes the menu and leaves the text. */
  close: () => void;
}

type Found<Item> = SuggestionMenuItem & { source: Item };

/** Part of an address or a time, not the start of a suggestion. */
const insideWord = /[\w.\-/]$/;

function $readMatch(menu: MenuSessionRule): TriggerMenuMatch | null {
  const match = $readTriggerMenuMatch([{ ...menu, allowedPrefixes: null }]);
  if (!match) return null;
  const node = $getNodeByKey(match.startKey);
  const before = $isTextNode(node)
    ? node.getTextContent().slice(0, match.startOffset)
    : '';
  return insideWord.test(before) ? null : { ...match, menu };
}

/**
 * Follows a trigger character in the text. `children` renders the menu while
 * there is something to offer; the caret stays in the text.
 */
export function SuggestionSession<Item extends { id: string }>({
  trigger,
  search,
  titleOf,
  $insert,
  ariaLabel,
  startOfLine = false,
  children,
}: {
  trigger: string;
  search: TriggerMenuSearch<Item>;
  titleOf: (item: Item) => string;
  /** Runs in an update, with the typed characters already removed. */
  $insert: (item: Item) => void;
  ariaLabel: string;
  /** @default false */
  startOfLine?: boolean;
  children: (state: TriggerMenuState<Item>) => ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  const options = useLatest({ search, titleOf, $insert });
  const menus = useMemo(() => {
    const rule: MenuSessionRule = {
      trigger,
      ariaLabel,
      startOfLine,
      hideWhenEmpty: true,
      keepItems: true,
      selectOnTab: true,
      $match: $readMatch,
      items: async ({ query, signal }) => {
        const found = await options.current.search(query, signal);
        return found.map(
          (source): Found<Item> => ({
            id: source.id,
            title: options.current.titleOf(source),
            command: () => options.current.$insert(source),
            source,
          })
        );
      },
    };
    return [rule];
  }, [trigger, ariaLabel, startOfLine, options]);
  const { controller, state } = useMenuController(menus);
  const claim = useCallback(
    (element: HTMLElement | null) =>
      element ? claimTrigger(editor, trigger) : undefined,
    [editor, trigger]
  );
  const items = useMemo(
    () => (state?.items ?? []).map((item) => (item as Found<Item>).source),
    [state?.items]
  );
  const select = (id: string) =>
    controller.select(state?.items.find((item) => item.id === id));
  return (
    <>
      <span ref={claim} hidden />
      {state && items.length > 0 ? (
        <MenuSurfaceProvider
          controller={controller}
          activeOption={state.option?.elementId}
          select={select}
          label={ariaLabel}
        >
          {children({
            query: state.match.query,
            items,
            active: items.find(({ id }) => id === state.option?.itemId),
            isLoading: state.pending,
            select,
            close: controller.close,
          })}
        </MenuSurfaceProvider>
      ) : null}
    </>
  );
}
