import type { CSSProperties } from 'react';
import { readMenuPosition, sameMenuPosition } from './menu-position.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';
import type { SuggestionMenuItem } from './trigger-menu-types.ts';

export interface TriggerMenuSnapshot {
  match: TriggerMenuMatch;
  items: readonly SuggestionMenuItem[];
  activeIndex: number;
  pending: boolean;
  position: CSSProperties | null;
  /** Highlighted option of a custom slash menu. */
  option?: { elementId: string; itemId: string };
}

/** The highlighted item, whichever menu is showing. */
export function highlightedItem(snapshot: TriggerMenuSnapshot | null) {
  if (!snapshot) return undefined;
  const { items, activeIndex, option } = snapshot;
  return option
    ? items.find(({ id }) => id === option.itemId)
    : items[activeIndex];
}

/** Whether the words moved since the menu was placed next to them. */
export function menuMoved(snapshot: TriggerMenuSnapshot | null) {
  if (!snapshot) return false;
  const { position, match } = snapshot;
  return !sameMenuPosition(position, readMenuPosition(match.menu.maxHeight));
}
