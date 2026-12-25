import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  $setCompositionKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { lastTypedLeaf } from './early-typing.ts';
import { readMenuPosition } from './menu-position.ts';
import {
  $readMenuSessionMatch,
  $selectMenuSessionItem,
  canFollow,
  loadItems,
  type MenuSessionRule,
  readOpenMatch,
} from './menu-session-rules.ts';
import type { SlashMenuSurface } from './slash-menu-surface.ts';
import { registerTriggerMenuCommands } from './trigger-menu-commands.ts';
import {
  type AriaRoot,
  clearMenuAria,
  registerMenuRoot,
  registerMenuViewport,
  setMenuAria,
} from './trigger-menu-lifecycle.ts';
import {
  sameTriggerMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';
import {
  highlightedItem,
  menuMoved,
  type TriggerMenuSnapshot,
} from './trigger-menu-snapshot.ts';
import type { SuggestionMenuItem } from './trigger-menu-types.ts';
import { ClosedMenu, isTyping } from './trigger-menu-typing.ts';

/** A composer-local subscription to Lexical, DOM selection and asynchronous item sources. */
export class TriggerMenuController {
  readonly panel = { current: null as HTMLDivElement | null };
  /** Set while a custom slash menu is on screen. */
  surface: SlashMenuSurface | null = null;
  /** Stay open without focus and while the page scrolls. */
  keepOpen = false;
  private snapshot: TriggerMenuSnapshot | null = null;
  private readonly closed = new ClosedMenu();
  private request: AbortController | null = null;
  private notify = () => {};
  private subscribed = false;
  private resume: TriggerMenuMatch | null = null;

  constructor(
    readonly editor: LexicalEditor,
    readonly menus: readonly MenuSessionRule[],
    readonly id: string
  ) {}

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => null;

  subscribe = (notify: () => void) => {
    this.notify = notify;
    this.subscribed = true;
    const unregister = mergeRegister(
      this.editor.registerUpdateListener((update) => {
        const typing = isTyping(update);
        this.refresh(typing, !typing && update.dirtyLeaves.size > 0);
      }),
      this.editor.registerEditableListener(() => this.refresh(false)),
      registerMenuRoot(this.editor, this.leave, this.panel, this.id, (root) =>
        this.syncAria(root)
      ),
      registerTriggerMenuCommands(this.editor, {
        isOpen: () => this.snapshot !== null,
        hasItems: () => Boolean(this.snapshot?.items.length),
        move: this.move,
        moveSideways: (side) => this.surface?.move(side) ?? false,
        select: () => this.select(),
        close: () => this.close(true),
        selectOnTab: () => Boolean(this.snapshot?.match.menu.selectOnTab),
        allowShiftEnter: () => this.snapshot?.match.menu.kind !== 'suggestion',
      }),
      registerMenuViewport(
        this.leave,
        this.panel,
        () => menuMoved(this.snapshot),
        () => this.keepOpen
      )
    );
    const match = readOpenMatch(this.editor, this.menus);
    const resume =
      match &&
      (sameTriggerMatch(match, this.resume) ||
        match.endKey === lastTypedLeaf.get(this.editor));
    lastTypedLeaf.delete(this.editor);
    if (resume) this.load(match);
    else if (match) this.closed.close(match, true);
    return () => {
      this.resume = this.snapshot?.match ?? null;
      this.subscribed = false;
      unregister();
      // Letting go of the root closed the menu; nobody dismissed it.
      this.closed.forget();
      this.request?.abort();
      this.request = null;
      this.publish(null);
    };
  };

  private publish(next: TriggerMenuSnapshot | null) {
    this.snapshot = next;
    this.syncAria();
    if (this.subscribed) this.notify();
  }

  syncAria(root: AriaRoot | null = this.editor.getRootElement()) {
    if (!root) return;
    const state = this.snapshot;
    if (!state) return clearMenuAria(root, this.id);
    const custom = this.surface && state.option?.elementId;
    const active = state.items[state.activeIndex]
      ? custom || `${this.id}-option-${state.activeIndex}`
      : null;
    setMenuAria(root, this.id, active);
  }

  close = (withKey = false) => {
    if (this.snapshot) this.closed.close(this.snapshot.match, withKey);
    lastTypedLeaf.delete(this.editor);
    this.request?.abort();
    this.request = null;
    if (this.snapshot) this.publish(null);
  };

  /** Focus or the page moved away. */
  private leave = () => void (this.keepOpen || this.close());

  refresh = (isTyped = true, restored = false) => {
    const match = readOpenMatch(this.editor, this.menus);
    if (!match) {
      this.close();
      // Preedit hides the menu temporarily. It does not replace the trigger.
      if (!this.editor.isComposing()) this.closed.forget();
      return;
    }
    if (restored) {
      this.close();
      this.closed.close(match, true);
      return;
    }
    const open = this.snapshot?.match ?? null;
    if (
      sameTriggerMatch(match, open) ||
      this.closed.staysClosed(match, isTyped || open !== null)
    )
      return;
    this.load(match);
  };

  private load(match: TriggerMenuMatch) {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    const last = this.snapshot;
    const isSame = match.menu.keepItems && last?.match.menu === match.menu;
    this.publish({
      match,
      items: isSame ? last.items : [],
      activeIndex: 0,
      pending: true,
      position:
        typeof window === 'undefined'
          ? null
          : readMenuPosition(match.menu.maxHeight),
    });
    const context = {
      query: match.query,
      editor: this.editor,
      signal: request.signal,
    };
    loadItems(match.menu, context, (items) => this.resolve(request, items));
  }

  private resolve(
    request: AbortController,
    items: readonly SuggestionMenuItem[]
  ) {
    if (
      !this.subscribed ||
      request !== this.request ||
      request.signal.aborted ||
      !this.snapshot
    )
      return;
    if (!items.length && this.snapshot.match.menu.hideWhenEmpty) {
      this.close();
      return;
    }
    this.publish({ ...this.snapshot, items, pending: false });
  }

  highlight = (activeIndex: number) => {
    if (!this.snapshot || !this.snapshot.items[activeIndex]) return;
    this.publish({ ...this.snapshot, activeIndex });
  };

  /** Highlights an option of a custom slash menu. */
  highlightOption = (element: HTMLElement | null | undefined) => {
    const itemId = element?.dataset.slashMenuOption;
    if (!this.snapshot || !element || !itemId) return;
    if (this.snapshot.option?.elementId === element.id) return;
    this.publish({
      ...this.snapshot,
      option: { elementId: element.id, itemId },
    });
  };

  move = (delta: number) => {
    if (!this.snapshot) return;
    if (this.surface) {
      this.surface.move(delta > 0 ? 'down' : 'up');
      return;
    }
    const { items, activeIndex, match } = this.snapshot;
    const next = activeIndex + delta;
    this.highlight(
      match.menu.wrapNavigation && items.length
        ? (next + items.length) % items.length
        : Math.max(0, Math.min(items.length - 1, next))
    );
  };

  select = (item = highlightedItem(this.snapshot)) => {
    const expected = this.snapshot?.match;
    if (
      !item ||
      !expected ||
      !this.snapshot?.items.includes(item) ||
      !this.editor.isEditable() ||
      !canFollow(this.editor, expected)
    )
      return;
    this.close();
    this.editor.update(() => {
      // Picking an item ends the word the keyboard was still composing.
      $setCompositionKey(null);
      const match = $readMenuSessionMatch(this.menus);
      const selection = $getSelection();
      if (!sameTriggerMatch(match, expected) || !$isRangeSelection(selection))
        return;
      $addUpdateTag(HISTORY_PUSH_TAG);
      $selectMenuSessionItem(expected, item, this.editor);
    });
  };
}
