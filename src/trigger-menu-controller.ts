import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  $setCompositionKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { composesEveryWord } from './ime.ts';
import { readMenuPosition, sameMenuPosition } from './menu-position.ts';
import {
  $readMenuSessionMatch,
  $selectMenuSessionItem,
  loadItems,
  type MenuSessionRule,
} from './menu-session-rules.ts';
import type { SlashMenuSurface } from './slash-menu-surface.ts';
import { registerTriggerMenuCommands } from './trigger-menu-commands.ts';
import {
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
  type TriggerMenuSnapshot,
} from './trigger-menu-snapshot.ts';
import type { SuggestionMenuItem } from './trigger-menu-types.ts';

/** A composer-local subscription to Lexical, DOM selection and asynchronous item sources. */
export class TriggerMenuController {
  readonly panel = { current: null as HTMLDivElement | null };
  /** Set while a custom slash menu is on screen. */
  surface: SlashMenuSurface | null = null;
  /** Stay open without focus and while the page scrolls. */
  keepOpen = false;
  private snapshot: TriggerMenuSnapshot | null = null;
  private dismissed: TriggerMenuMatch | null = null;
  private request: AbortController | null = null;
  private notify = () => {};
  private subscribed = false;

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
      this.editor.registerUpdateListener(this.refresh),
      this.editor.registerEditableListener(this.refresh),
      registerMenuRoot(this.editor, this.leave, this.panel, this.id, (root) =>
        this.syncAria(root)
      ),
      registerTriggerMenuCommands(this.editor, {
        isOpen: () => this.snapshot !== null,
        hasItems: () => Boolean(this.snapshot?.items.length),
        move: this.move,
        moveSideways: (side) => this.surface?.move(side) ?? false,
        select: () => this.select(),
        close: this.close,
        selectOnTab: () => Boolean(this.snapshot?.match.menu.selectOnTab),
        allowShiftEnter: () => this.snapshot?.match.menu.kind !== 'suggestion',
      }),
      registerMenuViewport(this.leave, this.panel, this.hasMoved)
    );
    this.refresh();
    return () => {
      this.subscribed = false;
      unregister();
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

  syncAria(
    root: Pick<
      HTMLElement,
      'getAttribute' | 'setAttribute' | 'removeAttribute'
    > | null = this.editor.getRootElement()
  ) {
    if (!root) return;
    const state = this.snapshot;
    if (!state) return clearMenuAria(root, this.id);
    const custom = this.surface && state.option?.elementId;
    const active = state.items[state.activeIndex]
      ? custom || `${this.id}-option-${state.activeIndex}`
      : null;
    setMenuAria(root, this.id, active);
  }

  close = () => {
    if (this.snapshot) this.dismissed = this.snapshot.match;
    this.request?.abort();
    this.request = null;
    if (this.snapshot) this.publish(null);
  };

  /** Focus or the page moved away. */
  private leave = () => {
    if (!this.keepOpen) this.close();
  };

  /** Whether the words moved since the menu was placed next to them. */
  private hasMoved = () => {
    const { position, match } = this.snapshot ?? {};
    return !sameMenuPosition(position, readMenuPosition(match?.menu.maxHeight));
  };

  refresh = () => {
    const editor = this.editor;
    const match =
      editor.isEditable() && !(editor.isComposing() && !composesEveryWord())
        ? editor.getEditorState().read(() => $readMenuSessionMatch(this.menus))
        : null;
    if (!match) {
      this.close();
      this.dismissed = null;
      return;
    }
    if (
      sameTriggerMatch(match, this.dismissed) ||
      sameTriggerMatch(match, this.snapshot?.match ?? null)
    )
      return;
    this.dismissed = null;
    this.load(match);
  };

  private load(match: TriggerMenuMatch) {
    this.request?.abort();
    const request = new AbortController();
    this.request = request;
    this.publish({
      match,
      items: [],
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
      (this.editor.isComposing() && !composesEveryWord())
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
