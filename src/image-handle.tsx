import type { LexicalEditor, NodeKey } from 'lexical';
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useRef,
} from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { removeImage, selectImage, updateImage } from './image-commands.ts';
import {
  type ResizeTarget,
  readBounds,
  shownWidth,
  startImageDrag,
} from './image-drag.ts';
import { layOutFigure } from './image-figure.ts';
import { roundPercent } from './image-layout.ts';
import {
  type ResizeSide,
  smallestPercent,
  stepWidth,
} from './image-resize-math.ts';
import type { EditorImage } from './image-source.ts';

/** Arrow keys pressed within this time are one undo step. */
const SAME_STEP = 1000;

export interface ImageHandleProps extends ResizeTarget {
  editor: LexicalEditor;
  nodeKey: NodeKey;
  image: EditorImage;
  side: ResizeSide;
  /** Both edges move together. */
  centered: boolean;
  /** Reached with Tab. One control per image is enough. */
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

function useHandleKeys(props: ImageHandleProps) {
  const { editor, nodeKey, image, figure, frame } = props;
  const last = useRef(0);
  return (event: KeyboardEvent) => {
    // Undo and other shortcuts still belong to the document.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.stopPropagation();
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      removeImage(editor, nodeKey);
      return;
    }
    if (event.key === 'Escape' || event.key === 'Enter') {
      event.preventDefault();
      editor.getRootElement()?.focus({ preventScroll: true });
      return;
    }
    const width = stepWidth(event.key, shownPercent(image, props), {
      rtl: getComputedStyle(figure).direction === 'rtl',
      smallest: smallestPercent(readBounds(props)),
    });
    if (width === undefined) return;
    event.preventDefault();
    const now = event.timeStamp;
    updateImage(
      editor,
      nodeKey,
      { displayWidth: width, ...fileSize(frame, image) },
      { merge: last.current > 0 && now - last.current < SAME_STEP }
    );
    last.current = now;
  };
}

function useHandleDrag(
  props: ImageHandleProps,
  label: RefObject<HTMLSpanElement | null>
) {
  const { editor, nodeKey, image, frame, centered, side } = props;
  return (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !event.isPrimary) return;
    // Keeps the caret, the text selection and the page where they are.
    event.preventDefault();
    event.stopPropagation();
    editor.getRootElement()?.focus({ preventScroll: true });
    selectImage(editor, nodeKey);
    props.onDragging(side);
    startImageDrag(event.currentTarget, event.nativeEvent, {
      figure: props.figure,
      frame,
      side,
      centered,
      onMove: (percent, snapped) => {
        if (!label.current) return;
        label.current.textContent = `${percent}%`;
        label.current.toggleAttribute('data-snapped', snapped);
      },
      onEnd: (width) => {
        if (width === undefined) layOutFigure(props.figure, image);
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
}

export function ImageHandle(props: ImageHandleProps) {
  const { side, dragging, image } = props;
  const { image: labels } = useEditorMessages();
  const label = useRef<HTMLSpanElement>(null);
  const onKeyDown = useHandleKeys(props);
  const onPointerDown = useHandleDrag(props, label);
  const percent = shownPercent(image, props);
  return (
    <div
      role="slider"
      tabIndex={props.tabbable ? 0 : -1}
      aria-label={labels.resize}
      aria-valuemin={smallestPercent(readBounds(props))}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${percent}%`}
      data-image-handle={side}
      data-dragging={dragging || undefined}
      className={`group/handle absolute inset-y-0 z-10 flex w-4 cursor-ew-resize touch-none justify-center outline-none select-none max-w-1/2 pointer-coarse:w-11 ${side === 'start' ? 'start-0' : 'end-0'}`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <span className="pointer-events-none sticky top-4 bottom-4 my-auto flex h-12 max-h-3/5 items-center">
        <span
          aria-hidden="true"
          className="h-full w-1.5 translate-x-(--grip-x,0) rounded-full border border-background/80 bg-foreground/75 transition-[translate,width] duration-150 group-focus-visible/handle:outline-2 group-focus-visible/handle:outline-focus group-data-dragging/handle:w-2 group-data-dragging/handle:transition-[width] motion-reduce:transition-none"
        />
        {dragging ? (
          <span
            ref={label}
            className={`absolute whitespace-nowrap rounded-md bg-overlay px-1.5 py-0.5 font-medium text-overlay-foreground text-xs tabular-nums shadow-overlay data-snapped:text-(--accent-text) ${side === 'start' ? 'start-4' : 'end-4'}`}
          >
            {percent}%
          </span>
        ) : null}
      </span>
    </div>
  );
}
