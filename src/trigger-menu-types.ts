import type { LexicalEditor } from 'lexical';
import type { ReactNode } from 'react';

export interface SuggestionMenuItem {
  id?: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  /** Runs inside a Lexical update, after the trigger and query have been removed. */
  command: (editor: LexicalEditor) => void;
}

export interface SuggestionMenuContext {
  query: string;
  editor: LexicalEditor;
}

export interface SuggestionMenuDefinition {
  /** A literal, non-empty trigger. Longer overlapping triggers take precedence. */
  trigger: string;
  items: (
    context: SuggestionMenuContext & { signal: AbortSignal }
  ) => readonly SuggestionMenuItem[] | Promise<readonly SuggestionMenuItem[]>;
  /** Overrides item.command; receives the same update and already-cleaned selection. */
  onSelect?: (
    context: SuggestionMenuContext & { item: SuggestionMenuItem }
  ) => void;
  /** Custom option content; the menu retains its ListBox, focus and keyboard behavior. */
  renderItem?: (
    context: SuggestionMenuContext & {
      item: SuggestionMenuItem;
      active: boolean;
    }
  ) => ReactNode;
  startOfLine?: boolean;
  /** Characters allowed before the trigger. Defaults to whitespace or '('; null allows any. */
  allowedPrefixes?: readonly string[] | null;
  allowSpaces?: boolean;
  maxHeight?: number;
  ariaLabel?: string;
  emptyContent?: ReactNode;
  disabled?: boolean;
}

export interface SuggestionMenusProps {
  menus: readonly SuggestionMenuDefinition[];
  disabled?: boolean;
}
