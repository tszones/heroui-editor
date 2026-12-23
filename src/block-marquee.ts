import {
  $getNearestNodeFromDOMNode,
  $getRoot,
  $setSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { createAutoScroll } from './auto-scroll.ts';
import { $blockAt } from './block-around.ts';
import { type Box, contentOffset } from './block-boxes.ts';
import { focusDocument } from './block-focus.ts';
import {
  $selectBlocks,
  $selectUpTo,
  clearBlockSelection,
} from './block-selection.ts';
import {
  $measureBlocks,
  blocksInBox,
  type MeasuredBlock,
} from './block-snapshot.ts';
import { $blocksByKey, $heldBlocks } from './block-tree.ts';
import { $isBlockSelection } from './selected-blocks.ts';
import { isAtTextStart } from './text-start.ts';

/** Movement that turns a click into a drag, in px. */
const THRESHOLD = 4;

interface Point {
  x: number;
  y: number;
}

/** Keeps a gesture from also placing the caret. Lasts until the next press. */
function swallowClick(document: Document): void {
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener('mousedown', swallow, options);
  document.addEventListener('click', swallow, options);
  document.addEventListener(
    'pointerup',
    () => setTimeout(() => events.abort(), 0),
    options
  );
}

/** The space around the text, where a drag selects blocks instead of words. */
function isMargin(
  event: PointerEvent,
  container: HTMLElement,
  root: HTMLElement
): boolean {
  const { target } = event;
  if (target !== container && target !== root && target !== root.parentElement)
    return false;
  if (isAtTextStart(root, event.clientX)) return false;
  // The scrollbar belongs to the container too.
  const { left, top } = container.getBoundingClientRect();
  return (
    event.clientX - left - container.clientLeft < container.clientWidth &&
    event.clientY - top - container.clientTop < container.clientHeight
  );
}

function selectInBox(
  editor: LexicalEditor,
  blocks: MeasuredBlock[],
  area: Box,
  upward: boolean,
  previous: NodeKey[]
): NodeKey[] {
  const keys = blocksInBox(blocks, area);
  const isSame =
    keys.length === previous.length &&
    keys.every((key, index) => key === previous[index]);
  if (isSame) return previous;
  editor.update(() => {
    const picked = $blocksByKey(keys);
    if (picked.length === 0) $setSelection(null);
    else if (upward) $selectBlocks(picked, picked.at(-1), picked[0]);
    else $selectBlocks(picked);
  });
  return keys;
}

/** One drag from the margin. The rectangle grows until the pointer is released. */
function startMarquee(
  editor: LexicalEditor,
  container: HTMLElement,
  press: PointerEvent,
  draw: (area: Box | null) => void
): void {
  const { ownerDocument } = container;
  const events = new AbortController();
  const options = { capture: true, signal: events.signal };
  const inContent = ({ x, y }: Point): Point => {
    const offset = contentOffset(container);
    return { x: x + offset.x, y: y + offset.y };
  };
  const start = inContent({ x: press.clientX, y: press.clientY });
  let pointer: Point = { x: press.clientX, y: press.clientY };
  let blocks: MeasuredBlock[] | null = null;
  let keys: NodeKey[] = [];

  const update = () => {
    if (!blocks) return;
    const end = inContent(pointer);
    const area = {
      top: Math.min(start.y, end.y),
      bottom: Math.max(start.y, end.y),
      left: Math.min(start.x, end.x),
      right: Math.max(start.x, end.x),
    };
    draw(area);
    keys = selectInBox(editor, blocks, area, end.y < start.y, keys);
  };
  const scroll = createAutoScroll(container, update);
  const root = editor.getRootElement();
  const finish = () => {
    events.abort();
    scroll.stop();
    root?.style.removeProperty('caret-color');
    draw(null);
    if (blocks) focusDocument(editor);
    // A click beside the text ends the selection, as in any list.
    else if (press.target !== root) clearBlockSelection(editor);
  };
  const begin = () => {
    blocks = editor.read(() =>
      $measureBlocks(editor, container, $heldBlocks($getRoot()))
    );
    ownerDocument.getSelection()?.removeAllRanges();
    // The browser keeps putting the caret of the press back.
    root?.style.setProperty('caret-color', 'transparent');
    swallowClick(ownerDocument);
  };
  ownerDocument.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerId !== press.pointerId) return;
      pointer = { x: event.clientX, y: event.clientY };
      const distance = Math.hypot(
        pointer.x - press.clientX,
        pointer.y - press.clientY
      );
      if (!blocks && distance < THRESHOLD) return;
      if (!blocks) begin();
      update();
      scroll.move(pointer.y);
    },
    options
  );
  // The press placed a caret. From here on the drag must not select text.
  ownerDocument.addEventListener(
    'selectstart',
    (event) => blocks && event.preventDefault(),
    options
  );
  ownerDocument.addEventListener('pointerup', finish, options);
  ownerDocument.addEventListener('pointercancel', finish, options);
}

/** Shift and a click select up to the clicked block. */
function extendTo(editor: LexicalEditor, event: PointerEvent): boolean {
  const { target } = event;
  if (!$isBlockSelection(editor.getEditorState()._selection)) return false;
  if (!(target instanceof Element) || target.closest('[data-block-gutter]'))
    return false;
  const key = editor.read(() =>
    $blockAt($getNearestNodeFromDOMNode(target))?.getKey()
  );
  if (!key) return false;
  editor.update(() => {
    const [head] = $blocksByKey([key]);
    if (head) $selectUpTo(head);
  });
  return true;
}

/** Selecting whole blocks with the mouse. */
export function bindBlockMarquee(
  editor: LexicalEditor,
  container: HTMLElement,
  draw: (area: Box | null) => void,
  signal: AbortSignal
): void {
  container.addEventListener(
    'pointerdown',
    (event) => {
      const root = editor.getRootElement();
      if (event.pointerType !== 'mouse' || event.button !== 0 || !root) return;
      if (!editor.isEditable()) return;
      if (event.shiftKey) {
        if (!extendTo(editor, event)) return;
        event.stopPropagation();
        swallowClick(container.ownerDocument);
        return;
      }
      if (isMargin(event, container, root))
        startMarquee(editor, container, event, draw);
    },
    { capture: true, signal }
  );
}
