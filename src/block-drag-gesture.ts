import { $getRoot, type LexicalEditor, type NodeKey } from 'lexical';
import { type AutoScroll, createAutoScroll } from './auto-scroll.ts';
import { type Box, contentOffset } from './block-boxes.ts';
import { readDraggedBlocks } from './block-drop.ts';
import { $measureBlocks, type MeasuredBlock } from './block-snapshot.ts';
import { type DropPlace, type DropSpot, findDropSpot } from './block-spot.ts';
import { supportsBlock } from './block-support.ts';
import { $heldBlocks } from './block-tree.ts';
import { isPhoneLayout } from './platform.ts';

/** Px a mouse moves before a press on the handle turns into a drag. */
const THRESHOLD = 4;
/** How long a finger rests on the handle, in ms, and how far it may slip. */
const HOLD = 250;
const SLIP = 10;
/** Px to the side that leave the level of a list as it is. */
const DRIFT = 8;
/** Px to the side before a drop can make columns. */
const SIDEWAYS = 24;
/** Px around the document that still belong to it. */
const REACH = 64;

export interface Point {
  x: number;
  y: number;
}

export interface BlockDragEvents {
  /** The blocks to move. Read when the drag starts. */
  keys: () => NodeKey[];
  onStart: (keys: NodeKey[], press: Point) => void;
  /** The pointer moved, or the document moved below it. */
  onMove: (pointer: Point, spot: DropSpot | null) => void;
  /** Without a place the blocks stay where they were. */
  onEnd: (keys: NodeKey[], place: DropPlace | null) => void;
}

const mirrorBox = (box: Box): Box => ({
  ...box,
  left: -box.right,
  right: -box.left,
});

const mirror = (block: MeasuredBlock): MeasuredBlock => ({
  ...block,
  box: mirrorBox(block.box),
  inner: block.inner.map(mirror),
  lanes: block.lanes.map((lane) => ({
    ...lane,
    box: mirrorBox(lane.box),
    blocks: lane.blocks.map(mirror),
  })),
});

const startOf = (blocks: MeasuredBlock[], key: NodeKey): number | undefined => {
  for (const block of blocks) {
    if (block.key === key) return block.box.left;
    const held = [...block.inner, ...block.lanes.flatMap((l) => l.blocks)];
    const start = startOf(held, key);
    if (start !== undefined) return start;
  }
  return undefined;
};

/** The pointer over the document, held at its edge while it can scroll on. */
function pointerIn(container: HTMLElement, { x, y }: Point): Point | null {
  const { top, bottom, left, right } = container.getBoundingClientRect();
  const { scrollTop, clientHeight, scrollHeight } = container;
  const above = scrollTop > 0 ? Number.POSITIVE_INFINITY : REACH;
  const below =
    scrollTop + clientHeight < scrollHeight - 1
      ? Number.POSITIVE_INFINITY
      : REACH;
  if (x < left - REACH || x > right + REACH) return null;
  if (y < top - above || y > bottom + below) return null;
  return { x, y: Math.max(top + 1, Math.min(bottom - 1, y)) };
}

/** Finds the place under the pointer. Measures again after an edit. */
function createFinder(
  editor: LexicalEditor,
  container: HTMLElement,
  keys: NodeKey[],
  press: Point
) {
  const root = editor.getRootElement() ?? container;
  const isRtl = getComputedStyle(root).direction === 'rtl';
  const toStart = isRtl ? -1 : 1;
  const measure = () => {
    const blocks = editor.read(() =>
      $measureBlocks(editor, container, $heldBlocks($getRoot()))
    );
    return isRtl ? blocks.map(mirror) : blocks;
  };
  let blocks: MeasuredBlock[] | null = measure();
  let dragged = readDraggedBlocks(editor, keys);
  const start = startOf(blocks, keys[0]) ?? 0;
  return {
    reset() {
      blocks = null;
      dragged = readDraggedBlocks(editor, keys);
      return dragged.keys.size > 0;
    },
    find(pointer: Point): DropSpot | null {
      const inside = pointerIn(container, pointer);
      if (!inside) return null;
      blocks ??= measure();
      const offset = contentOffset(container);
      const across = (pointer.x - press.x) * toStart;
      const beyond = Math.max(0, Math.abs(across) - DRIFT);
      const spot = findDropSpot(
        blocks,
        {
          x: (inside.x + offset.x) * toStart,
          y: inside.y + offset.y,
          edge: start + Math.sign(across) * beyond,
          sides:
            Math.abs(across) >= SIDEWAYS &&
            !dragged.hasColumns &&
            supportsBlock(editor, 'sideBySide') &&
            !isPhoneLayout(),
        },
        dragged
      );
      return spot && isRtl ? { ...spot, line: mirrorBox(spot.line) } : spot;
    },
  };
}

interface Session {
  keys: NodeKey[];
  finder: ReturnType<typeof createFinder>;
  scroll: AutoScroll;
  unbind: () => void;
}

function listen(
  page: Document,
  signal: AbortSignal,
  on: {
    onMove: (event: PointerEvent) => void;
    onEnd: (event: PointerEvent) => void;
    onKeyDown: (event: KeyboardEvent) => void;
    onScroll: () => void;
    isHeld: () => boolean;
  }
): void {
  const options = { capture: true, signal };
  const block = (event: Event) => {
    if (on.isHeld() && event.cancelable) event.preventDefault();
  };
  page.addEventListener('pointermove', on.onMove, options);
  page.addEventListener('pointerup', on.onEnd, options);
  page.addEventListener('pointercancel', on.onEnd, options);
  page.addEventListener('scroll', on.onScroll, options);
  page.addEventListener('selectstart', block, options);
  page.addEventListener('contextmenu', block, options);
  page.addEventListener('touchmove', block, { ...options, passive: false });
  page.defaultView?.addEventListener('keydown', on.onKeyDown, options);
}

/**
 * Follows a press on the handle until it ends. A mouse drags as soon as it
 * moves, a finger after a short rest. Has no look of its own.
 */
export function trackBlockDrag(
  editor: LexicalEditor,
  container: HTMLElement,
  press: PointerEvent,
  events: BlockDragEvents
): void {
  const page = container.ownerDocument;
  const controller = new AbortController();
  const start: Point = { x: press.clientX, y: press.clientY };
  const isTouch = press.pointerType === 'touch';
  let pointer = start;
  let session: Session | null = null;
  let spot: DropSpot | null = null;

  const update = () => {
    if (!session) return;
    spot = session.finder.find(pointer);
    events.onMove(pointer, spot);
  };
  const finish = (place: DropPlace | null) => {
    clearTimeout(hold);
    controller.abort();
    if (!session) return;
    session.scroll.stop();
    session.unbind();
    events.onEnd(session.keys, place);
  };
  const begin = () => {
    const keys = events.keys();
    if (keys.length === 0 || !editor.isEditable()) return finish(null);
    const finder = createFinder(editor, container, keys, start);
    const unbind = editor.registerUpdateListener(
      ({ dirtyElements, dirtyLeaves }) => {
        if (dirtyElements.size + dirtyLeaves.size === 0) return;
        if (finder.reset()) update();
        else finish(null);
      }
    );
    const scroll = createAutoScroll(container, update);
    session = { keys, finder, scroll, unbind };
    events.onStart(keys, start);
    update();
  };
  const hold = isTouch ? setTimeout(begin, HOLD) : undefined;

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== press.pointerId) return;
    pointer = { x: event.clientX, y: event.clientY };
    const distance = Math.hypot(pointer.x - start.x, pointer.y - start.y);
    if (!session) {
      if (isTouch && distance > SLIP) finish(null);
      if (isTouch || distance < THRESHOLD) return;
      begin();
    }
    update();
    session?.scroll.move(pointer.y);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!session || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    finish(null);
  };
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId !== press.pointerId) return;
    finish(event.type === 'pointerup' ? (spot?.place ?? null) : null);
  };
  listen(page, controller.signal, {
    onMove,
    onEnd,
    onKeyDown,
    onScroll: update,
    // The page must not select text, open a menu or scroll along.
    isHeld: () => session !== null || isTouch,
  });
}
