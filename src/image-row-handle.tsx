import type { LexicalEditor, NodeKey } from 'lexical';
import { type PointerEvent, useRef } from 'react';
import { changeImage } from './image-commands.ts';
import { innerWidth, moveGrip } from './image-drag.ts';
import { $figureOf, layOutFigure } from './image-figure.ts';
import { ImageGrip, writePercent } from './image-grip.tsx';
import { roundPercent, rowShareStyle } from './image-layout.ts';
import { followPointer } from './image-pointer.ts';
import { type ResizeSide, stepWidth } from './image-resize-math.ts';
import { $rowOf } from './image-row.ts';
import { $setRowShares } from './image-row-arrange.ts';
import { rowShares } from './image-row-math.ts';
import {
  dragPair,
  pairLimits,
  type RowPair,
  type RowSplit,
  splitPair,
} from './image-row-resize.ts';
import { $getImageNode } from './image-select-query.ts';
import { pressGrip, useGripDrag, useGripKeys } from './use-image-grip.ts';
import type { ImageRow } from './use-image-row.ts';
import { usePercent } from './use-percent.ts';

/** The edges between two pictures. None where they stand below each other. */
export function rowSides(
  { index, images }: ImageRow,
  figure: HTMLElement
): readonly ResizeSide[] {
  const column = innerWidth(figure.parentElement ?? figure);
  if (figure.offsetWidth >= column - 1) return [];
  if (index === 0) return ['end'];
  return index === images.length - 1 ? ['start'] : ['start', 'end'];
}

function pairAt(
  { images, index }: ImageRow,
  side: ResizeSide,
  figure: HTMLElement
): RowPair {
  // The border is not shared out.
  const own = figure.getBoundingClientRect().width - 2;
  return {
    images,
    before: side === 'end' ? index : index - 1,
    space: own / rowShares(images)[index],
  };
}

function saveSplit(
  editor: LexicalEditor,
  key: NodeKey,
  { saved }: RowSplit,
  merge = false
) {
  changeImage(editor, key, (image) => $setRowShares($rowOf(image), saved), {
    merge,
  });
}

function rowFigures(editor: LexicalEditor, { keys }: ImageRow) {
  const figures = keys.map((key) => editor.getElementByKey(key));
  return {
    show: (shares: readonly number[]) => {
      for (const [index, figure] of figures.entries())
        figure?.style.setProperty('--row-share', rowShareStyle(shares[index]));
    },
    putBack: () =>
      editor.getEditorState().read(() => {
        for (const [index, key] of keys.entries()) {
          const image = $getImageNode(key);
          const figure = figures[index];
          if (image && figure)
            layOutFigure(figure, $figureOf(image), { again: true });
        }
      }),
  };
}

export interface RowHandleProps {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  figure: HTMLElement;
  row: ImageRow;
  side: ResizeSide;
  tabbable: boolean;
  dragging: boolean;
  onDragging: (side: ResizeSide | null) => void;
}

/** Changes how two pictures of a row share its width. */
export function RowHandle(props: RowHandleProps) {
  const { editor, nodeKey, figure, row, side, dragging } = props;
  const label = useRef<HTMLSpanElement>(null);
  const drag = useGripDrag();
  const write = usePercent();
  const pair = pairAt(row, side, figure);
  const { both, least, most } = pairLimits(pair);
  const share = rowShares(row.images)[row.index];
  const rtl = getComputedStyle(figure).direction === 'rtl';
  const smallest = Math.ceil(least * 1000) / 10;
  const largest = Math.floor(most * 1000) / 10;

  const onKeyDown = useGripKeys(props, (key, merge) => {
    const percent = stepWidth(key, roundPercent(share * 100), {
      rtl,
      smallest,
      largest,
    });
    if (percent === undefined) return false;
    const own = percent / 100;
    const split = splitPair(pair, side === 'end' ? own : both - own);
    saveSplit(editor, nodeKey, split, merge);
    return true;
  });

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!pressGrip(props, event)) return;
    props.onDragging(side);
    const handle = event.currentTarget;
    const figures = rowFigures(editor, row);
    const forward = rtl ? -1 : 1;
    let split: RowSplit | undefined;
    drag.stop.current = followPointer(handle, event.nativeEvent, {
      onTravel: (pixels) => {
        if (!split && pixels === 0) return;
        const next = dragPair(pair, pixels * forward);
        split = next;
        figures.show(next.shares);
        moveGrip(handle, next.beyond * forward);
        const percent = roundPercent(next.shares[row.index] * 100);
        writePercent(label, write(percent), next.snapped);
      },
      onEnd: (kept) => {
        moveGrip(handle);
        if (kept && split) saveSplit(editor, nodeKey, split);
        else figures.putBack();
        props.onDragging(null);
      },
    });
  };

  return (
    <ImageGrip
      ref={drag.ref}
      side={side}
      tabbable={props.tabbable}
      dragging={dragging}
      label={label}
      percent={roundPercent(share * 100)}
      smallest={smallest}
      largest={largest}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  );
}
