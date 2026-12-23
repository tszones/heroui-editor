'use client';

import { Button, Modal } from '@heroui/react';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import type { MouseEvent } from 'react';
import { swipe, useTurning } from './image-lightbox-turning.ts';
import type { LightboxLabels } from './image-zoom.tsx';

export { readPictures } from './image-pictures.ts';

export interface LightboxPicture {
  src: string;
  alt: string;
  caption: string;
}

export interface ImageLightboxProps {
  pictures: readonly LightboxPicture[];
  start: number;
  /** Of the document: its next picture is on the left in Arabic. */
  dir: 'ltr' | 'rtl';
  labels: LightboxLabels;
  isOpen: boolean;
  onClose: () => void;
}

function Arrow({
  label,
  icon: Icon,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
}) {
  return (
    <Button
      isIconOnly
      variant="ghost"
      aria-label={label}
      className="size-9 min-w-9 rounded-full [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11 [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:min-w-11"
      onPress={onPress}
    >
      <Icon aria-hidden="true" className="size-5" />
    </Button>
  );
}

/** The arrows point where the next picture comes from, in either direction. */
function Pager({
  place,
  alt,
  dir,
  labels,
  turn,
}: Pick<ImageLightboxProps, 'dir' | 'labels'> & {
  place: string;
  alt: string;
  turn: (to: 1 | -1) => void;
}) {
  const { previousImage, nextImage } = labels;
  const [left, right] =
    dir === 'rtl' ? [nextImage, previousImage] : [previousImage, nextImage];
  return (
    <div
      dir="ltr"
      className="flex items-center gap-2 text-sm text-muted tabular-nums"
    >
      <Arrow label={left} icon={ChevronLeft} onPress={() => turn(-1)} />
      <span aria-live="polite">
        {place}
        <span className="sr-only">{alt ? `: ${alt}` : ''}</span>
      </span>
      <Arrow label={right} icon={ChevronRight} onPress={() => turn(1)} />
    </div>
  );
}

/** Shows the pictures of a document one at a time, as large as they fit. */
export function ImageLightbox(props: ImageLightboxProps) {
  const { pictures, dir, labels, isOpen, onClose } = props;
  const { index, turn, listen, onImage } = useTurning(props);
  const { src, alt, caption } = pictures[index];
  const place = `${index + 1} / ${pictures.length}`;
  /** A finger on the picture may be about to zoom, so only a mouse closes there. */
  const onClick = ({ target, currentTarget, nativeEvent }: MouseEvent) => {
    const { pointerType } = nativeEvent as globalThis.PointerEvent;
    const onPicture =
      target instanceof HTMLImageElement && pointerType === 'mouse';
    const onSpace =
      target === currentTarget || target === currentTarget.firstElementChild;
    if (onSpace || onPicture) onClose();
  };
  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      className="bg-background"
    >
      <Modal.Container size="full">
        <Modal.Dialog
          aria-label={labels.enlarge}
          className="h-full max-w-none rounded-none bg-transparent p-0 shadow-none"
        >
          <div
            ref={listen}
            dir={dir}
            onClick={onClick}
            className="flex h-full flex-col items-center gap-3 px-4 pt-14 pb-4 sm:px-16"
          >
            <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-3">
              <img
                key={`${index} ${src}`}
                ref={onImage}
                src={src}
                alt={alt}
                draggable={false}
                referrerPolicy="no-referrer"
                onPointerDown={(event) => swipe(event, turn)}
                className="min-h-0 max-w-full touch-pan-y touch-pinch-zoom rounded-lg object-contain select-none pointer-fine:cursor-zoom-out"
              />
              {caption ? (
                <p className="max-h-24 max-w-2xl shrink-0 overflow-y-auto text-center text-sm leading-6 text-muted wrap-anywhere">
                  {caption}
                </p>
              ) : null}
            </div>
            {pictures.length > 1 ? (
              <Pager
                place={place}
                alt={alt}
                dir={dir}
                labels={labels}
                turn={turn}
              />
            ) : null}
          </div>
          <Modal.CloseTrigger
            aria-label={labels.closeImage}
            className="rounded-full [@media(pointer:coarse),(pointer:fine)_and_(hover:none)]:size-11"
          />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
