import type { LexicalEditor } from 'lexical';
import { readScreenArea } from './selection-toolbar-measure.ts';
import {
  type MenuDirection,
  nextOption,
  placeSlashMenu,
  type SlashMenuPlacement,
  type SlashMenuSide,
} from './slash-menu-geometry.ts';
import type { TriggerMenuMatch } from './trigger-menu-match.ts';

export interface SlashSurfaceOptions {
  placement: SlashMenuPlacement;
  container: HTMLElement | null;
  /** Left and right, when the options themselves have no use for them. */
  onStep?: (step: 1 | -1) => void;
}

const optionSelector = '[data-slash-menu-option]';

/** The trigger character, so the menu does not move while typing. */
function readTrigger(
  editor: LexicalEditor,
  match?: TriggerMenuMatch
): DOMRect | null {
  if (!match) return null;
  const text = editor.getElementByKey(match.startKey)?.firstChild;
  if (!(text instanceof Text)) return null;
  const range = document.createRange();
  range.setStart(text, Math.min(match.startOffset, text.length));
  range.setEnd(text, Math.min(match.startOffset + 1, text.length));
  return range.getBoundingClientRect();
}

/** Position and arrow keys for whatever a slash menu style renders. */
export class SlashMenuSurface {
  private side?: SlashMenuSide;

  constructor(
    private readonly editor: LexicalEditor,
    readonly element: HTMLElement,
    private readonly highlight: (option?: HTMLElement) => void,
    private readonly options: () => SlashSurfaceOptions,
    private readonly match: () => TriggerMenuMatch | undefined
  ) {}

  private rtl(): boolean {
    const root = this.editor.getRootElement();
    return Boolean(root && getComputedStyle(root).direction === 'rtl');
  }

  private list(): HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>(optionSelector)];
  }

  active(): HTMLElement | undefined {
    return this.list().find(
      (option) => option.getAttribute('aria-selected') === 'true'
    );
  }

  first(): HTMLElement | undefined {
    return this.list()[0];
  }

  /** Handles an arrow key. `false` leaves it to the text. */
  move(direction: MenuDirection): boolean {
    const options = this.list();
    const active = this.active();
    const rtl = this.rtl();
    const index = nextOption(
      options.map((option) => option.getBoundingClientRect()),
      active ? options.indexOf(active) : -1,
      direction,
      rtl
    );
    if (index !== null) {
      this.highlight(options[index]);
      return true;
    }
    const { onStep } = this.options();
    if (!onStep || direction === 'up' || direction === 'down') return false;
    onStep((direction === 'right') !== rtl ? 1 : -1);
    return true;
  }

  place = () => {
    const root = this.editor.getRootElement();
    const caret = readTrigger(this.editor, this.match());
    if (!root || !caret) return;
    const { element } = this;
    const { container, placement } = this.options();
    const box = container?.getBoundingClientRect();
    const area = box ?? readScreenArea(root);
    element.style.setProperty(
      '--slash-menu-width',
      `${area.right - area.left - 16}px`
    );
    const { side, left, offset, maxHeight } = placeSlashMenu({
      placement,
      caret,
      panel: { width: element.offsetWidth, height: element.offsetHeight },
      area,
      rtl: this.rtl(),
      side: this.side,
    });
    this.side = side;
    const edges = box ?? {
      left: 0,
      top: 0,
      bottom: document.documentElement.clientHeight,
    };
    element.dataset.side = side;
    element.style.setProperty('--slash-menu-height', `${maxHeight}px`);
    element.style.left = `${left - edges.left}px`;
    if (side === 'below') {
      element.style.top = `${area.top + offset - edges.top}px`;
      element.style.bottom = 'auto';
    } else {
      element.style.top = 'auto';
      element.style.bottom = `${edges.bottom - area.bottom + offset}px`;
    }
    element.style.visibility = 'visible';
  };
}

/** Scrolls inside the menu only; the page must not move. */
export function revealOption(option: HTMLElement, within: HTMLElement): void {
  for (
    let parent = option.parentElement;
    parent;
    parent = parent === within ? null : parent.parentElement
  ) {
    if (parent.scrollHeight <= parent.clientHeight) continue;
    const box = parent.getBoundingClientRect();
    const rect = option.getBoundingClientRect();
    if (rect.top < box.top) parent.scrollTop -= box.top - rect.top + 4;
    else if (rect.bottom > box.bottom)
      parent.scrollTop += rect.bottom - box.bottom + 4;
  }
}
