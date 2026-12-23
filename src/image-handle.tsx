import type { LexicalEditor, NodeKey } from 'lexical';
import { type PointerEvent, useRef } from 'react';
import { updateImage } from './image-commands.ts';
import {
  type ResizeTarget,
  readBounds,
  shownWidth,
  startImageDrag,
} from './image-drag.ts';
import { layOutFigure } from './image-figure.ts';
import { ImageGrip, writePercent } from './image-grip.tsx';
import { imageFigure, roundPercent } from './image-layout.ts';
import {
  type ResizeSide,
  smallestPercent,
  stepWidth,
} from './image-resize-math.ts';
import type { EditorImage } from './image-source.ts';
import { pressGrip, useGripDrag, useGripKeys } from './use-image-grip.ts';
import { usePercent } from './use-percent.ts';

export interface ImageHandleProps extends ResizeTarget {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  image: EditorImage;
  side: ResizeSide;
  /** Both edges move together. */
  centered: boolean;
  tabbable: boolean;
  dragging: boolean;
  onDragging: (side: ResizeSide | null) => void;
}

/** Pixels of the file, for images saved before the editor stored them. */
function fileSize(frame: HTMLElement, { width }: EditorImage) {
  const img = width ? null : frame.querySelector('img');
  return img?.naturalWidth
    ? { width: img.naturalWidth, height: img.naturalHeight }
    : undefined;
}

function shownPercent(image: EditorImage, target: ResizeTarget): number {
  if (typeof image.displayWidth === 'number') return image.displayWidth;
  const { column } = readBounds(target);
  return column ? roundPercent((shownWidth(target) / column) * 100) : 100;
}

/** Changes the width of an image that stands alone. */
export function ImageHandle(props: ImageHandleProps) {
  const { editor, nodeKey, image, figure, frame, side, centered } = props;
  const label = useRef<HTMLSpanElement>(null);
  const drag = useGripDrag();
  const write = usePercent();
  const percent = shownPercent(image, props);
  const smallest = smallestPercent(readBounds(props));

  const onKeyDown = useGripKeys(props, (key, merge) => {
    const rtl = getComputedStyle(figure).direction === 'rtl';
    const width = stepWidth(key, percent, { rtl, smallest });
    if (width === undefined) return false;
    const change = { displayWidth: width, ...fileSize(frame, image) };
    updateImage(editor, nodeKey, change, { merge });
    return true;
  });

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!pressGrip(props, event)) return;
    props.onDragging(side);
    drag.stop.current = startImageDrag(event.currentTarget, event.nativeEvent, {
      figure,
      frame,
      side,
      centered,
      onMove: (width, snapped) => writePercent(label, write(width), snapped),
      onEnd: (width) => {
        if (width === undefined)
          layOutFigure(figure, imageFigure(image), { again: true });
        else
          updateImage(editor, nodeKey, {
            displayWidth: width,
            align: centered ? 'center' : image.align,
            ...fileSize(frame, image),
          });
        props.onDragging(null);
      },
    });
  };

  return (
    <ImageGrip
      ref={drag.ref}
      side={side}
      tabbable={props.tabbable}
      dragging={props.dragging}
      label={label}
      percent={percent}
      smallest={smallest}
      largest={100}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  );
}
