import type { LexicalEditor, NodeKey } from 'lexical';
import { type RefObject, useRef, useState } from 'react';
import type { Box } from './block-boxes.ts';
import { trackBlockDrag } from './block-drag-gesture.ts';
import { dropBlocks } from './block-drop.ts';
import {
  type BlockGhost,
  createBlockGhost,
  isMotionReduced,
} from './block-ghost.ts';
import { fadeBlocks, readPlaces, settleBlocks } from './block-settle.ts';
import type { DropPlace } from './block-spot.ts';

const sameLine = (a: Box | null, b: Box | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.top === b.top &&
    a.bottom === b.bottom &&
    a.left === b.left &&
    a.right === b.right);

/** Drops the blocks and lets them glide from the ghost to their new place. */
async function dropFrom(
  ghost: BlockGhost,
  editor: LexicalEditor,
  container: HTMLElement,
  keys: NodeKey[],
  place: DropPlace
): Promise<void> {
  const before = readPlaces(editor, container);
  const from = ghost.places();
  ghost.remove();
  const placed = dropBlocks(editor, keys, place);
  if (isMotionReduced()) return;
  for (const [index, key] of placed.entries()) {
    const box = from[Math.min(index, from.length - 1)];
    if (box) before.set(key, { x: box.left, y: box.top });
  }
  await settleBlocks(editor, before);
}

/** Dragging blocks by their handle. */
export function useBlockDrag(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLDivElement | null>,
  {
    keysOf,
    onStart,
    onEnd,
    onSettled,
  }: {
    keysOf: (key: NodeKey) => NodeKey[];
    onStart: (keys: NodeKey[]) => void;
    onEnd: () => void;
    /** The blocks stopped moving, so what floats over them can follow. */
    onSettled: () => void;
  }
) {
  const [line, setLine] = useState<Box | null>(null);
  const [isDragging, setDragging] = useState(false);
  const active = useRef(false);
  const settling = useRef(false);
  const dragged = useRef(false);

  const press = (event: PointerEvent, key: NodeKey) => {
    dragged.current = false;
    const container = containerRef.current;
    if (!container || event.button !== 0 || !event.isPrimary) return;
    let ghost: BlockGhost | null = null;
    let unfade = () => {};
    trackBlockDrag(editor, container, event, {
      keys: () => keysOf(key),
      onStart(keys, at) {
        active.current = true;
        dragged.current = true;
        setDragging(true);
        container.toggleAttribute('data-block-dragging', true);
        ghost = createBlockGhost(editor, container, keys, at);
        unfade = fadeBlocks(editor, keys);
        onStart(keys);
      },
      onMove(pointer, spot) {
        ghost?.moveTo(pointer);
        const next = spot?.line ?? null;
        setLine((current) => (sameLine(current, next) ? current : next));
      },
      onEnd(keys, place) {
        active.current = false;
        setLine(null);
        container.toggleAttribute('data-block-dragging', false);
        unfade();
        const motion =
          ghost && place && dropFrom(ghost, editor, container, keys, place);
        ghost?.remove();
        onEnd();
        settling.current = true;
        void Promise.resolve(motion).then(() => {
          settling.current = false;
          setDragging(false);
          onSettled();
        });
      },
    });
  };
  return {
    press,
    isDragging,
    isActive: () => active.current,
    /** Blocks are gliding, so where they are on the screen says nothing. */
    isSettling: () => settling.current,
    /** A press that turned into a drag opens no menu. A key still does. */
    wasDrag: ({ pointerType }: { pointerType: string }) =>
      dragged.current && !['keyboard', 'virtual'].includes(pointerType),
    element: line && <DropLine line={line} />,
  };
}

function DropLine({ line: { top, bottom, left, right } }: { line: Box }) {
  const isUpright = left === right;
  return (
    <div
      key={isUpright ? 'upright' : 'flat'}
      aria-hidden
      data-block-drop-line
      className={`pointer-events-none absolute z-50 rounded-full bg-accent transition-[top,left,width,height] duration-75 ease-out motion-reduce:transition-none ${isUpright ? 'w-[3px] -translate-x-1/2' : 'h-[3px] -translate-y-1/2'}`}
      style={
        isUpright
          ? { top, left, height: bottom - top }
          : { top, left, width: right - left }
      }
    />
  );
}
