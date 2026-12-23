import type { LexicalEditor } from 'lexical';
import { isEditingArea } from './editing-area.ts';
import { isComposingKey } from './ime.ts';
import { captureSelection } from './link-url.ts';
import { isTouchScreen } from './platform.ts';
import { onNextFrame } from './scroll-reach.ts';
import { paintSelection } from './selection-paint.ts';
import { SelectionToolbarFocus } from './selection-toolbar-focus.ts';
import { holdOrPlace } from './selection-toolbar-geometry.ts';
import { consumeKey } from './selection-toolbar-keyboard.ts';
import {
  listen,
  registerToolbarCommands,
  watchPanel,
} from './selection-toolbar-listeners.ts';
import {
  hasNoRoom,
  readPlacementInput,
  readSelectionRect,
} from './selection-toolbar-measure.ts';
import { HandleRoom } from './selection-toolbar-room.ts';
import {
  canFormat,
  closed,
  DismissedSelection,
  type SelectionToolbarOptions,
  type SelectionToolbarSnapshot,
  type SelectionToolbarView,
  sameSnapshot,
  selectionSignature,
} from './selection-toolbar-session.ts';

/**
 * Decides when the selection toolbar is open and where it sits. One instance
 * per toolbar; it reads the DOM only in response to events, never on render.
 */
export class SelectionToolbarController {
  private snapshot = closed;
  private readonly focus: SelectionToolbarFocus;
  private readonly room: HandleRoom;
  private notify = () => {};
  private dragging = false;
  /** The field is finished; the buttons return only if the toolbar stays. */
  private leaving = false;
  /** Selection the toolbar was last placed for. */
  private placedFor = '';
  /** Dismissed with Escape, or left behind by a paste. */
  private readonly dismissed = new DismissedSelection();
  private settle = 0;

  constructor(
    readonly editor: LexicalEditor,
    private options: SelectionToolbarOptions
  ) {
    this.focus = new SelectionToolbarFocus(editor, () => ({
      ...this.snapshot,
      ...this.options,
    }));
    this.room = new HandleRoom(editor, this.focus, () => ({
      ...this.options,
      open: this.snapshot.open,
    }));
  }

  getSnapshot = () => this.snapshot;
  getServerSnapshot = () => closed;

  configure(options: SelectionToolbarOptions) {
    const keys = Object.keys(options) as (keyof SelectionToolbarOptions)[];
    const changed = keys.some((key) => options[key] !== this.options[key]);
    this.options = options;
    if (!changed) return;
    this.placedFor = '';
    this.schedule();
  }

  /** Callback ref for the panel element. */
  attach = (panel: HTMLElement | null) => {
    if (!panel) return;
    this.focus.panel = panel;
    const stopWatching = watchPanel(panel, this.schedule, () => {
      this.focus.menusChanged();
      this.schedule();
    });
    this.schedule();
    return () => {
      stopWatching();
      this.focus.panel = null;
    };
  };

  subscribe = (notify: () => void) => {
    this.notify = notify;
    const stopListening = listen({
      down: this.onPointerDown,
      up: this.onPointerUp,
      focus: this.schedule,
      view: this.onViewport,
      place: this.focus,
    });
    const unregister = registerToolbarCommands(this.editor, {
      update: this.onUpdate,
      editable: this.schedule,
      key: this.focus.onShortcut,
      escape: this.onEscape,
      link: this.onLink,
    });
    this.schedule();
    return () => {
      stopListening();
      unregister();
      this.frame.cancel();
      window.clearTimeout(this.settle);
      this.room.stop();
      paintSelection(this.editor, false);
      this.snapshot = closed;
      this.notify = () => {};
    };
  };

  /** Swaps the buttons for a field, keeping the selection it applies to. */
  show = (view: SelectionToolbarView) => {
    this.leaving = view === 'tools';
    const draft = captureSelection(this.editor);
    if (!this.leaving) this.publish({ ...this.snapshot, view, draft });
    this.schedule();
  };

  private onPointerDown = (event: PointerEvent) => {
    this.focus.lastKey = '';
    const root = this.editor.getRootElement();
    if (event.button !== 0 || !(event.target instanceof Node)) return;
    if (!root?.contains(event.target)) return;
    // A press starts a new selection, so wait until the pointer is released.
    this.dragging = true;
    this.dismissed.clear();
    this.close();
  };

  private onPointerUp = (event: PointerEvent) => {
    this.focus.released(event);
    if (!this.dragging) return;
    this.dragging = false;
    // The browser collapses or finishes the selection after this event.
    window.setTimeout(this.schedule, 0);
  };

  private onUpdate = ({ tags }: { tags: ReadonlySet<string> }) => {
    if (this.snapshot.open) return this.schedule();
    this.dismissed.keepPasted(this.editor, tags);
    if (!isTouchScreen()) return this.schedule();
    // Dragging the native handles sends no pointer events to the page.
    window.clearTimeout(this.settle);
    this.settle = window.setTimeout(this.schedule, 220);
  };

  /** Follow the page exactly; only a change of block type holds the toolbar. */
  private onViewport = () => {
    this.placedFor = '';
    this.schedule();
    this.room.viewChanged();
  };

  private onLink = () => {
    // The keys can come before the toolbar is there, or right after the selection
    // went away. Where a field was closed, the first look brings back the buttons.
    this.refresh();
    if (!this.isPlaced()) this.refresh();
    if (!this.snapshot.open) return false;
    this.show('link');
    return true;
  };

  private isPlaced = () => this.snapshot.open && !!this.snapshot.position;

  private onEscape = (event: KeyboardEvent) => {
    if (!this.snapshot.open || isComposingKey(event)) return false;
    consumeKey(event);
    this.dismissed.keep(this.editor);
    this.close();
    return true;
  };

  private wantsOpen(): boolean {
    if (this.dragging || !canFormat(this.editor) || !this.focus.isInside())
      return false;
    return !this.dismissed.isCurrent(this.editor);
  }

  private readonly frame = onNextFrame(() => this.refresh());
  schedule = this.frame.schedule;

  private refresh() {
    const root = this.editor.getRootElement();
    const { panel } = this.focus;
    if (!root || !panel || !this.wantsOpen()) return this.close();
    const rect = readSelectionRect(this.editor);
    if (!rect) return this.close();
    const writing = isEditingArea(root, document.activeElement);
    if (hasNoRoom(root, rect, writing, this.options.keepOpen))
      return this.close();
    paintSelection(this.editor, !writing);
    // Menus are anchored to the toolbar, so it stays put while one is open.
    if (this.snapshot.open && this.focus.hasOpenMenu()) return;
    if (
      this.snapshot.view !== 'tools' &&
      (this.leaving || !this.snapshot.open)
    ) {
      // Buttons first, so the next frame measures them and not the field.
      this.publish({ ...this.snapshot, view: 'tools', draft: null });
      return this.schedule();
    }
    const input = readPlacementInput(this.options, root, panel, rect);
    const signature = selectionSignature(this.editor);
    const current = this.snapshot.position;
    const holds = this.snapshot.open && signature === this.placedFor;
    const position = holdOrPlace(holds ? current : null, input);
    this.placedFor = signature;
    if (!this.snapshot.open) this.room.wait();
    this.publish({
      ...this.snapshot,
      open: true,
      position: panel.childElementCount > 0 ? position : null,
      availableWidth: input.area.right - input.area.left - 16,
    });
  }

  private close() {
    paintSelection(this.editor, false);
    // Only `open` changes: the exit fades what was there, where it was.
    this.publish({ ...this.snapshot, open: false });
  }

  private publish(next: SelectionToolbarSnapshot) {
    if (sameSnapshot(this.snapshot, next)) return;
    this.snapshot = next;
    this.notify();
  }
}
