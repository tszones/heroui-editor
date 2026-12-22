import type { LexicalEditor } from 'lexical';
import type { LucideIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { checkCommand, checkTrigger } from './command-check.ts';
import type { BlockDefinition, BlockGroup } from './define-block.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import type { LocalizedText } from './localized-text.ts';

/** What a command can do. Each call is one undo step and works after `await`. */
export interface CommandContext {
  /** Types at the caret, in place of the selected text. */
  insertText(text: string): void;
  /** Adds a block from `extensions` at the caret. */
  insertBlock<Data extends object>(
    block: BlockDefinition<Data>,
    data?: Partial<Data>
  ): void;
  /** The selected text, or an empty string. */
  selectedText: string;
  /** For everything else: the Lexical editor. */
  editor: LexicalEditor;
}

/** `menu` is the slash menu and the Insert menu. */
export type CommandPlace = 'menu' | 'toolbar' | 'selection';

export interface CommandOptions {
  /** Lowercase letters, digits and dashes, for example `insert-date`. */
  id: string;
  /** One text, or one per language, `{ en: 'Date', 'zh-CN': '日期' }`. */
  label: LocalizedText;
  /** Any icon from lucide-react, or a component that takes `className`. */
  icon: LucideIcon;
  /** Runs when the command is chosen. May be async. */
  run(context: CommandContext): void | Promise<void>;
  /**
   * For example `Mod+Shift+D`. `Mod` is Command on a Mac and Control elsewhere.
   * Shown in the menu and in the tooltip.
   */
  shortcut?: `Mod+${string}` | `Alt+${string}`;
  /** Where it is offered. Defaults to `['menu']`; `[]` leaves the shortcut. */
  places?: readonly CommandPlace[];
  /** More words that find it in the slash menu. */
  keywords?: readonly string[];
  /** Part of the slash menu. Defaults to `insert`. */
  group?: BlockGroup;
}

/** A command to pass to `Editor` in `extensions`. */
export type CommandDefinition = CommandOptions & { readonly kind: 'command' };

/** One menu item, toolbar button and shortcut that run the same code. */
export function defineCommand(options: CommandOptions): CommandDefinition {
  checkCommand(options);
  return { ...options, kind: 'command' };
}

export interface TriggerItem {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Runs after the trigger and the typed words are gone. */
  run(context: CommandContext): void | Promise<void>;
}

export interface TriggerOptions {
  /** Characters that open the menu, such as `{{` or `#`. */
  trigger: string;
  /** Name of the menu for screen readers. */
  label: LocalizedText;
  /** What to offer for the words typed after the trigger. */
  items(request: {
    query: string;
    /** Aborted when the writer goes on typing. Pass it to `fetch`. */
    signal: AbortSignal;
  }): readonly TriggerItem[] | Promise<readonly TriggerItem[]>;
  /**
   * Only at the start of a line.
   * @default false
   */
  startOfLine?: boolean;
  /**
   * Keep the menu open after a space.
   * @default false
   */
  allowSpaces?: boolean;
  /**
   * Characters that may stand before the trigger. `null` allows any.
   * @default whitespace and `(`
   */
  allowedPrefixes?: readonly string[] | null;
  /** Draws a row. The menu keeps its focus and keys. */
  renderItem?(row: {
    item: TriggerItem;
    query: string;
    isActive: boolean;
  }): ReactNode;
  /**
   * Shown when `items` returns nothing.
   * @default the text of `messages.writing.noResults`
   */
  emptyContent?: LocalizedText | ReactElement;
}

/** A trigger to pass to `Editor` in `extensions`. */
export type TriggerDefinition = TriggerOptions & { readonly kind: 'trigger' };

/** Characters that open a menu of your own while writing. */
export function defineTrigger(options: TriggerOptions): TriggerDefinition {
  checkTrigger(options);
  return { ...options, kind: 'trigger' };
}

/** Anything `Editor` takes in `extensions`. `DocumentReader` uses the blocks. */
export type EditorExtension =
  | BlockDefinition
  | NodeBlockDefinition
  | CommandDefinition
  | TriggerDefinition;
