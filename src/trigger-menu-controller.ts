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
import { registerTriggerMenuCommands } from './trigger-menu-commands.ts';
import {
  $readTriggerMenuMatch,
  sameTriggerMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';
import type {
  SuggestionMenuDefinition,
  SuggestionMenuItem,
} from './trigger-menu-types.ts';
import { registerViewportDismiss } from './viewport-dismiss.ts';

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
    readonly menus: readonly SuggestionMenuDefinition[],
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
      this.editor.registerRootListener((root) => this.syncAria(root)),
      registerTriggerMenuCommands(this.editor, {
        isOpen: () => this.snapshot !== null,
        hasItems: () => Boolean(this.snapshot?.items.length),
        move: this.move,
        select: () => this.select(),
        close: this.close,
      }),
      this.watchViewport()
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

  private watchViewport() {
    if (typeof window === 'undefined') return () => {};
    const unregister = registerViewportDismiss(this.close, this.panel);
    const root = this.editor.getRootElement();
    const blur = (event: FocusEvent) => {
      if (
        event.relatedTarget instanceof Node &&
        this.panel.current?.contains(event.relatedTarget)
      )
        return;
      this.close();
    };
    root?.addEventListener('blur', blur);
    root?.addEventListener('compositionstart', this.close);
    return () => {
      unregister();
      root?.removeEventListener('blur', blur);
      root?.removeEventListener('compositionstart', this.close);
    };
  }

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
    } else if (root.getAttribute('aria-controls') === this.id) {
      root.removeAttribute('aria-controls');
      root.removeAttribute('aria-activedescendant');
    }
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
        ? editor.getEditorState().read(() => $readTriggerMenuMatch(this.menus))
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
    this.publish({ ...this.snapshot, items, pending: false });
  }

  highlight = (activeIndex: number) => {
    if (!this.snapshot || !this.snapshot.items[activeIndex]) return;
    this.publish({ ...this.snapshot, activeIndex });
  };

  move = (delta: number) => {
    if (!this.snapshot) return;
    this.highlight(
      Math.max(
        0,
        Math.min(
          this.snapshot.items.length - 1,
          this.snapshot.activeIndex + delta
        )
      )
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
      const match = $readTriggerMenuMatch(this.menus);
      const selection = $getSelection();
      if (!sameTriggerMatch(match, expected) || !$isRangeSelection(selection))
        return;
      $addUpdateTag(HISTORY_PUSH_TAG);
      selection.anchor.set(expected.startKey, expected.startOffset, 'text');
      selection.focus.set(expected.endKey, expected.endOffset, 'text');
      selection.removeText();
      const context = { editor: this.editor, query: expected.query, item };
      if (expected.menu.onSelect) expected.menu.onSelect(context);
      else item.command(this.editor);
    });
  };
}
