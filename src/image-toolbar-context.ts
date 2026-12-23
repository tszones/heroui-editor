import type { LexicalEditor, NodeKey } from 'lexical';
import { createContext, useContext } from 'react';
import type { ImageToolbarView } from './image-field-request.ts';
import type { ImageAlign, ImageWidth } from './image-layout.ts';
import type { EditorImage } from './image-source.ts';
import type { ImageToolbarSide } from './image-toolbar-session.ts';

export interface ImageToolbarState {
  editor: LexicalEditor;
  /** The selected image. Pass the key to your own commands. */
  key: NodeKey;
  image: EditorImage;
  isOpen: boolean;
  side: ImageToolbarSide;
  /** Room for the toolbar in pixels. Drop controls when it is short. */
  availableWidth: number;
  /** What makes sense for this image in this place. */
  can: {
    align: boolean;
    /** The page has room past the text on both sides. */
    bleed: boolean;
    download: boolean;
    /** False when `formats` leaves out `link`. */
    link: boolean;
    /** Another image is next to it, and the page is wide enough for a row. */
    row: boolean;
    /** The host offers `blockStyles` for images. */
    style: boolean;
    /** The host stores files, so a picture can come from the device. */
    upload: boolean;
    /** False in a row: there the pictures share the width. */
    width: boolean;
  };
  setAlign: (align: ImageAlign) => void;
  /** Nothing goes back to the size of the file. */
  setWidth: (width: ImageWidth | undefined) => void;
  /** Stands beside other images. */
  isInRow: boolean;
  /** Puts it beside the image next to it, or the row below each other. */
  toggleRow: () => void;
  hasCaption: boolean;
  /** Puts the caret in the caption, making one first if needed. */
  editCaption: () => void;
  removeCaption: () => void;
  setAltText: (altText: string) => void;
  /** False when the address is not allowed. Null removes the link. */
  setLink: (url: string | null) => boolean;
  openLink: () => void;
  /** Keeps the width, caption, link and alt text. */
  replaceWithFile: (file: File) => void;
  /** False when the address is not allowed. */
  replaceWithUrl: (url: string) => boolean;
  download: () => void;
  /** Opens the panel with the styles of the image. */
  openStyles: () => void;
  remove: () => void;
  /** Swaps the buttons for a field; `tools` brings them back. */
  show: (view: ImageToolbarView) => void;
  /** Move focus back to the document; the image stays selected. */
  returnToEditor: () => void;
}

export const ImageToolbarStateContext = createContext<ImageToolbarState | null>(
  null
);

/** State and actions of the surrounding `ImageToolbar`. */
export function useImageToolbar(): ImageToolbarState {
  const state = useContext(ImageToolbarStateContext);
  if (!state) throw new Error('useImageToolbar must run inside ImageToolbar.');
  return state;
}
