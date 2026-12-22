import type { LexicalEditor } from 'lexical';
import { findCaret, scrollToCaret } from './caret-in-view.ts';
import { isTouchScreen } from './platform.ts';
import type { SelectionToolbarFocus } from './selection-toolbar-focus.ts';
import { MARGIN } from './selection-toolbar-geometry.ts';
import {
  type PlacementOptions,
  readPlacementInput,
  readSelectionRect,
} from './selection-toolbar-measure.ts';

const SETTLED = 200;

/**
 * On a phone the system hangs its handles below the selection, and the toolbar
 * rests on the keyboard. Close to the keyboard it would lie on the handles, so
 * the page slides up. Only once, when the toolbar opens: a page that slides
 * under a dragged handle would change the selection.
 */
export class HandleRoom {
  private timer = 0;
  private height = 0;

  constructor(
    private readonly editor: LexicalEditor,
    private readonly focus: SelectionToolbarFocus,
    private readonly state: () => PlacementOptions & { open: boolean }
  ) {}

  /** The toolbar opens. The keyboard may only come up after that. */
  wait() {
    this.stop();
    if (!isTouchScreen() || this.state().container) return;
    this.timer = window.setTimeout(this.make, SETTLED);
  }

  /** The page moved, or the keyboard changed the height one can see. */
  viewChanged() {
    const height = window.visualViewport?.height ?? 0;
    if (this.timer || height !== this.height) this.wait();
    this.height = height;
  }

  stop() {
    window.clearTimeout(this.timer);
    this.timer = 0;
  }

  private make = () => {
    this.timer = 0;
    const root = this.editor.getRootElement();
    const { panel } = this.focus;
    const rect = readSelectionRect(this.editor);
    const options = this.state();
    if (!root || !panel || !rect || !options.open) return;
    if (document.activeElement !== root || this.focus.hasOpenMenu()) return;
    const { area, gap } = readPlacementInput(options, root, panel, rect);
    const room = gap + panel.offsetHeight + MARGIN;
    const isCovered = rect.bottom + room > area.bottom;
    if (!isCovered || rect.height + room > area.bottom - area.top) return;
    const caret = findCaret(root);
    if (!caret) return;
    // The keyboard cancels a smooth scroll, and Chrome then ignores the next.
    const words = { ...caret, top: rect.top, bottom: rect.bottom };
    scrollToCaret(words, room, 'instant');
  };
}
