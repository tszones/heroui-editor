import type { LexicalEditor, NodeKey } from 'lexical';
import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react';
import { offeredStyles } from './block-style-registry.ts';
import { openBlockStyles } from './block-style-tracker.ts';
import { imageBleedRoom } from './image-bleed.ts';
import {
  downloadImage,
  editImageCaption,
  removeImage,
  removeImageCaption,
  updateImage,
} from './image-commands.ts';
import { measureImage } from './image-measure.ts';
import { $getCaption, $getImageNode } from './image-query.ts';
import { type EditorImage, imageSource } from './image-source.ts';
import type { ImageToolbarState } from './image-toolbar-context.ts';
import type { ImageToolbarController } from './image-toolbar-controller.ts';
import type { ImageToolbarSnapshot } from './image-toolbar-session.ts';
import { imageUploads } from './image-upload.ts';
import { normalizeUrl } from './link-url.ts';
import { returnToEditor } from './selection-toolbar-session.ts';
import { ImageUploadContext } from './use-image-submit.ts';

/** Changes only when something the toolbar shows about the image changes. */
function readFacts(editor: LexicalEditor, key: NodeKey | null): string {
  return editor.getEditorState().read(() => {
    const node = key ? $getImageNode(key) : null;
    return node
      ? JSON.stringify([node.getImage(), $getCaption(node) !== null])
      : '';
  });
}

function useImageFacts(editor: LexicalEditor, key: NodeKey | null) {
  const subscribe = useCallback(
    (notify: () => void) => editor.registerUpdateListener(notify),
    [editor]
  );
  const facts = useSyncExternalStore(
    subscribe,
    () => readFacts(editor, key),
    () => ''
  );
  return useMemo(
    () => (facts ? (JSON.parse(facts) as [EditorImage, boolean]) : null),
    [facts]
  );
}

async function replaceWithUrl(
  editor: LexicalEditor,
  key: NodeKey,
  src: string
) {
  const size = await measureImage(src);
  updateImage(editor, key, { src, width: size?.width, height: size?.height });
}

function imageActions(
  editor: LexicalEditor,
  key: NodeKey,
  image: EditorImage,
  upload: Parameters<ReturnType<typeof imageUploads>['start']>[2] | undefined
) {
  const update = (change: Partial<EditorImage>) =>
    updateImage(editor, key, change);
  return {
    setAlign: (align) => update({ align }),
    setWidth: (displayWidth) => update({ displayWidth }),
    editCaption: () => editImageCaption(editor, key),
    removeCaption: () => removeImageCaption(editor, key),
    setAltText: (altText) => update({ altText: altText.trim() }),
    setLink: (url) => {
      const link = url === null ? undefined : normalizeUrl(url);
      if (link === '') return false;
      update({ link });
      return true;
    },
    openLink: () => {
      if (image.link) window.open(image.link, '_blank', 'noopener,noreferrer');
    },
    replaceWithFile: (file) => {
      if (upload) imageUploads(editor).start(key, file, upload, true);
    },
    replaceWithUrl: (url) => {
      const src = imageSource(url);
      if (src) void replaceWithUrl(editor, key, src);
      return src !== null;
    },
    download: () => void downloadImage(image.src),
    openStyles: () => void openBlockStyles(editor, key),
    remove: () => removeImage(editor, key),
    returnToEditor: () => returnToEditor(editor),
  } satisfies Partial<ImageToolbarState>;
}

/** Null until an image has been selected for the first time. */
export function useImageToolbarState(
  controller: ImageToolbarController,
  snapshot: ImageToolbarSnapshot
): ImageToolbarState | null {
  const { editor } = controller;
  const { key, open, position, availableWidth } = snapshot;
  const upload = useContext(ImageUploadContext);
  const facts = useImageFacts(editor, key);
  const side = position?.side ?? 'above';
  return useMemo(() => {
    if (!key || !facts) return null;
    const [image, hasCaption] = facts;
    return {
      editor,
      key,
      image,
      hasCaption,
      isOpen: open,
      side,
      availableWidth,
      can: {
        align: typeof image.displayWidth !== 'string',
        bleed: imageBleedRoom(editor.getElementByKey(key)),
        download: true,
        style: offeredStyles(editor).image !== undefined,
        upload: upload !== undefined,
      },
      ...imageActions(editor, key, image, upload),
      show: controller.show,
    };
  }, [controller, editor, key, facts, open, side, availableWidth, upload]);
}
