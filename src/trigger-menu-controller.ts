import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import type { CSSProperties } from 'react';
import { readMenuPosition } from './menu-position.ts';
import {
  $readMenuSessionMatch,
  $selectMenuSessionItem,
  type MenuSessionRule,
} from './menu-session-rules.ts';
import { registerTriggerMenuCommands } from './trigger-menu-commands.ts';
import {
  clearMenuAria,
  registerMenuRoot,
  registerMenuViewport,
} from './trigger-menu-lifecycle.ts';
import {
  sameTriggerMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';
import type { SuggestionMenuItem } from './trigger-menu-types.ts';

export interface TriggerMenuSnapshot {
  match: TriggerMenuMatch;
  items: readonly SuggestionMenuItem[];
  activeIndex: number;
  pending: boolean;
  position: CSSProperties | null;
}

/** A composer-local subscription to Lexical, DOM selection and asynchronous item sources. */
export class TriggerMenuController {
  readonly panel = { current: null as HTMLDivElement | null };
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
      registerMenuRoot(this.editor, this.close, this.panel, this.id, (root) =>
        this.syncAria(root)
      ),
      registerTriggerMenuCommands(this.editor, {
        isOpen: () => this.snapshot !== null,
        hasItems: () => Boolean(this.snapshot?.items.length),
        move: this.move,
        select: () => this.select(),
        close: this.close,
        selectOnTab: () => Boolean(this.snapshot?.match.menu.selectOnTab),
        allowShiftEnter: () => this.snapshot?.match.menu.kind !== 'suggestion',
      }),
      registerMenuViewport(this.close, this.panel)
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
    if (state) {
      root.setAttribute('aria-controls', this.id);
      if (state.items[state.activeIndex])
        root.setAttribute(
          'aria-activedescendant',
          `${this.id}-option-${state.activeIndex}`
        );
      else root.removeAttribute('aria-activedescendant');
    } else clearMenuAria(root, this.id);
  }

  close = () => {
    if (this.snapshot) this.dismissed = this.snapshot.match;
    this.request?.abort();
    this.request = null;
    if (this.snapshot) this.publish(null);
  };

  refresh = () => {
    const editor = this.editor;
    const match =
      editor.isEditable() && !editor.isComposing()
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
    try {
      const items = match.menu.items({
        query: match.query,
        editor: this.editor,
        signal: request.signal,
      });
      if (items instanceof Promise || 'then' in items) {
        Promise.resolve(items).then(
          (result) => this.resolve(request, result),
          () => this.resolve(request, [])
        );
      } else this.resolve(request, items);
    } catch {
      this.resolve(request, []);
    }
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

  move = (delta: number) => {
    if (!this.snapshot) return;
    const { items, activeIndex, match } = this.snapshot;
    const next = activeIndex + delta;
    this.highlight(
      match.menu.wrapNavigation && items.length
        ? (next + items.length) % items.length
        : Math.max(0, Math.min(items.length - 1, next))
    );
  };

  select = (item = this.snapshot?.items[this.snapshot.activeIndex]) => {
    const expected = this.snapshot?.match;
    if (
      !item ||
      !expected ||
      !this.snapshot?.items.includes(item) ||
      !this.editor.isEditable() ||
      this.editor.isComposing()
    )
      return;
    this.close();
    this.editor.update(() => {
      const match = $readMenuSessionMatch(this.menus);
      const selection = $getSelection();
      if (!sameTriggerMatch(match, expected) || !$isRangeSelection(selection))
        return;
      $addUpdateTag(HISTORY_PUSH_TAG);
      $selectMenuSessionItem(expected, item, this.editor);
    });
  };
}
