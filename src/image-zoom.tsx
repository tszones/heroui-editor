'use client';

import { type ComponentType, type ReactNode, useState } from 'react';
import { imageClasses } from './block-classes.ts';
import type { ImageLightboxProps, LightboxPicture } from './image-lightbox.tsx';
import { isOffline } from './online.ts';

/** The viewer is only downloaded when a picture is about to be enlarged. */
const load = async () =>
  isOffline() ? null : import('./image-lightbox.tsx').catch(() => null);

export interface LightboxLabels {
  enlarge: string;
  previousImage: string;
  nextImage: string;
  closeImage: string;
}

export interface ImageLightboxState {
  /** Shows the picture of the figure that holds this element. */
  open: (from: Element) => void;
  /** Render it next to the control that opens it. */
  element: ReactNode;
}

function readPicture(image: HTMLImageElement): LightboxPicture {
  const caption = image.closest('figure')?.querySelector('figcaption');
  return {
    src: image.currentSrc || image.src,
    alt: image.alt,
    caption: caption?.innerText.trim() ?? '',
  };
}

/** Every picture around this one that can be enlarged. A linked one follows its link. */
function readPictures(from: Element) {
  const own = from.closest('figure')?.querySelector('img');
  if (!own) return null;
  const document = from.closest('[data-lexical-editor], [data-editor-reader]');
  const all = document?.querySelectorAll<HTMLImageElement>(
    '[data-image-frame] img, [data-image-zoom] img'
  );
  const images = [...(all ?? [])].filter((image) => !image.closest('a'));
  const start = images.indexOf(own);
  return start < 0
    ? { pictures: [readPicture(own)], start: 0 }
    : { pictures: images.map(readPicture), start };
}

/** Opens pictures large, with the others of the document one key away. */
export function useLightbox(labels: LightboxLabels): ImageLightboxState {
  const [shown, setShown] = useState<
    | (Pick<ImageLightboxProps, 'pictures' | 'start' | 'dir'> & {
        Viewer: ComponentType<ImageLightboxProps>;
        isOpen: boolean;
        session: number;
      })
    | null
  >(null);
  const open = async (from: Element) => {
    const found = readPictures(from);
    const dir = getComputedStyle(from).direction === 'rtl' ? 'rtl' : 'ltr';
    const viewer = found && (await load());
    // Offline the page stays as it is.
    if (viewer)
      setShown((last) => ({
        ...found,
        dir,
        Viewer: viewer.ImageLightbox,
        isOpen: true,
        session: (last?.session ?? 0) + 1,
      }));
  };
  const close = () => setShown((now) => now && { ...now, isOpen: false });
  return {
    open: (from) => void open(from),
    element: shown && (
      <shown.Viewer
        key={shown.session}
        pictures={shown.pictures}
        start={shown.start}
        dir={shown.dir}
        isOpen={shown.isOpen}
        labels={labels}
        onClose={close}
      />
    ),
  };
}

/** Makes a picture that is only read open large. */
export function ImageZoom({
  alt,
  labels,
  children,
}: {
  alt: string;
  labels: LightboxLabels;
  children: ReactNode;
}) {
  const { open, element } = useLightbox(labels);
  return (
    <>
      <button
        type="button"
        data-image-zoom=""
        aria-haspopup="dialog"
        aria-label={alt ? `${labels.enlarge}: ${alt}` : labels.enlarge}
        className={imageClasses.zoom}
        onPointerEnter={() => void load()}
        onClick={({ currentTarget }) => {
          // Safari leaves a clicked button without focus, and closing returns there.
          currentTarget.focus({ preventScroll: true });
          open(currentTarget);
        }}
      >
        {children}
      </button>
      {element}
    </>
  );
}
