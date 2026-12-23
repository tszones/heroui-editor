import type { LexicalEditor } from 'lexical';
import { tabbableIn } from './focus-step.ts';
import { returnToEditor } from './return-to-editor.ts';
import { type Reach, watchReach } from './scroll-reach.ts';
import { focusFirstControl } from './selection-toolbar-keyboard.ts';

interface FocusState {
  open: boolean;
  /** `tools` shows buttons; any other view is a field that keeps focus. */
  view: string;
  keepOpen: boolean;
  /** Element the toolbar is rendered in instead of the page. */
  container: HTMLElement | null;
}

/**
 * A field is the last thing on the page, though it belongs to the text. Tab
 * would leave the page there, so it goes around. Escape leads out.
 */
function stayInside(panel: HTMLElement, event: KeyboardEvent) {
  const stops = tabbableIn(panel);
  if (event.shiftKey) stops.reverse();
  if (document.activeElement !== stops.at(-1)) return;
  event.preventDefault();
  stops[0].focus();
}

/** Knows where focus is, and gives it back to the text when a control is done. */
export class SelectionToolbarFocus {
  panel: HTMLElement | null = null;
  lastKey = '';
  private expanded = false;
  /** A menu just closed and its trigger has not got focus back yet. */
  private settling = false;

  constructor(
    private readonly editor: LexicalEditor,
    private readonly state: () => FocusState
  ) {}

  root = () => this.editor.getRootElement();

  private readonly reaches = watchReach(() => this.state().container);

  /** A closed toolbar without focus stays closed wherever the page goes. */
  isMovedBy = (event: Event): Reach =>
    (this.state().open || this.isInside()) && this.reaches(event);

  /** Runs before React Aria, whose open tooltip would swallow the Escape. */
  onKey = (event: KeyboardEvent) => {
    this.lastKey = event.key;
    const { panel } = this;
    if (!panel?.contains(document.activeElement) || this.hasOpenMenu()) return;
    if (this.state().view !== 'tools') {
      if (event.key === 'Tab') stayInside(panel, event);
      return;
    }
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    returnToEditor(this.editor);
  };

  /** Alt F10 goes from the text to the toolbar. */
  onShortcut = (event: KeyboardEvent) => {
    if (event.key !== 'F10' || !event.altKey || !this.state().open)
      return false;
    event.preventDefault();
    focusFirstControl(this.panel);
    return true;
  };

  /** Menus are portalled, so the trigger tells whether one is open. */
  hasOpenMenu(): boolean {
    return Boolean(this.panel?.querySelector('[aria-expanded="true"]'));
  }

  isInside(): boolean {
    const active = document.activeElement;
    return Boolean(
      this.state().keepOpen ||
        this.settling ||
        this.root()?.contains(active) ||
        this.panel?.contains(active) ||
        this.hasOpenMenu()
    );
  }

  /** After a click the text keeps focus, so typing goes on where it was. */
  released({ target }: PointerEvent) {
    if (!(target instanceof Node) || !this.panel?.contains(target)) return;
    window.setTimeout(() => {
      const active = document.activeElement;
      if (this.state().view !== 'tools' || this.hasOpenMenu()) return;
      if (active instanceof HTMLInputElement) return;
      if (this.panel?.contains(active)) returnToEditor(this.editor);
    }, 0);
  }

  /** After a choice focus goes back to the text, after Escape to the trigger. */
  menusChanged() {
    const expanded = this.hasOpenMenu();
    if (this.expanded && !expanded) {
      this.settling = true;
      const escaped = this.lastKey === 'Escape';
      window.setTimeout(() => this.leaveMenu(escaped), escaped ? 300 : 16);
    }
    this.expanded = expanded;
  }

  private leaveMenu(escaped: boolean) {
    this.settling = false;
    const { keepOpen, open } = this.state();
    if (this.hasOpenMenu() || !open) return;
    const active = document.activeElement;
    const inPanel = Boolean(this.panel?.contains(active));
    // A link or comment field may have opened in place of the menu.
    if (active instanceof HTMLInputElement || (escaped && inPanel)) return;
    const lost =
      active === document.body ||
      active?.closest('[role="dialog"], [role="menu"]');
    if (inPanel || (lost && !keepOpen)) returnToEditor(this.editor);
  }
}
