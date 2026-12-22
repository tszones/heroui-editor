import { useEditorMessages } from './editor-messages.tsx';
import { type ImageLightboxState, useLightbox } from './image-zoom.tsx';

/** Opens an image of the editor large, from a control of your own. */
export function useImageLightbox(): ImageLightboxState {
  return useLightbox(useEditorMessages().image);
}
