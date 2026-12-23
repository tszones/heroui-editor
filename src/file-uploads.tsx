import { DRAG_DROP_PASTE } from '@lexical/rich-text';
import { eventFiles, mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getSelection,
  $isDecoratorNode,
  $isRangeSelection,
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  COMMAND_PRIORITY_NORMAL,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeMutation,
  PASTE_COMMAND,
} from 'lexical';
import { useCallback } from 'react';
import {
  $insertDocumentBlock,
  $restoreBlockSelection,
} from './block-insert.ts';
import {
  acceptsFiles,
  hasFileNode,
  PICK_FILES_COMMAND,
} from './file-commands.ts';
import { $createFileNode, FileNode } from './file-node.tsx';
import {
  type FileUploader,
  fileName,
  fileSource,
  videoSource,
} from './file-source.ts';
import {
  retryOfflineUploads,
  settleUpload,
  startUpload,
  stopUploads,
} from './upload-store.ts';
import { UploadedNode } from './uploaded-node.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';
import { measureVideo } from './video-measure.ts';
import { $createVideoNode, VideoNode } from './video-node.tsx';

const isVideo = (file: File) => file.type.startsWith('video/');

/** A video becomes a plain attachment where only those are offered. */
const takesFile = (editor: LexicalEditor, file: File) =>
  acceptsFiles(editor, 'file') ||
  (isVideo(file) && acceptsFiles(editor, 'video'));

/** Starts the upload and returns how to create the block that shows it. */
function uploadBlock(
  editor: LexicalEditor,
  file: File,
  uploader: FileUploader
): () => LexicalNode {
  const name = fileName(file.name);
  if (!isVideo(file) || !acceptsFiles(editor, 'video')) {
    const id = startUpload(editor, { file, uploader, accept: fileSource });
    return () => $createFileNode({ src: '', name, size: file.size }, id);
  }
  const measured = measureVideo(file);
  let size: Awaited<typeof measured>;
  const id = startUpload(editor, {
    file,
    // The address and the shape arrive together, so the page moves once.
    uploader: async (...request) => {
      const [url, natural] = await Promise.all([
        uploader(...request),
        measured,
      ]);
      size = natural;
      return url;
    },
    accept: videoSource,
    finish: (node) => {
      if (node instanceof VideoNode) node.setLayout(size ?? {});
    },
  });
  return () => $createVideoNode({ src: '', name }, id);
}

interface Place {
  selection: BaseSelection | null;
  /** Pictures from the same drop went in just now. */
  isAfterPictures?: boolean;
}

/** The picture right above the caret, when that is at the start of a line. */
function $pictureAbove(): LexicalNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || selection.anchor.offset > 0) return null;
  const line = selection.anchor.getNode().getTopLevelElement();
  const above = line?.getPreviousSibling() ?? null;
  return $isDecoratorNode(above) ? above : null;
}

function insertFiles(
  editor: LexicalEditor,
  files: readonly File[],
  uploader: FileUploader,
  { selection, isAfterPictures }: Place
) {
  const taken = files.filter((file) => takesFile(editor, file));
  if (!editor.isEditable() || taken.length === 0) return;
  const blocks = taken.map((file) => uploadBlock(editor, file, uploader));
  editor.update(
    () => {
      $restoreBlockSelection(selection);
      let last = isAfterPictures ? $pictureAbove() : null;
      for (const $create of blocks) {
        const node = $create();
        if (last) last.insertAfter(node);
        else $insertDocumentBlock(node);
        last = node;
      }
    },
    { tag: HISTORY_PUSH_TAG }
  );
}

/** Undo and redo can bring back a block from before its upload finished. */
function settleReturningBlocks(editor: LexicalEditor) {
  return (mutations: Map<string, NodeMutation>) => {
    const ids = editor.getEditorState().read(() =>
      [...mutations].flatMap(([key, change]) => {
        const node = change === 'destroyed' ? null : $getNodeByKey(key);
        return node instanceof UploadedNode && node.getUpload()
          ? [node.getUpload()]
          : [];
      })
    );
    for (const id of new Set(ids)) settleUpload(editor, id);
  };
}

function registerFiles(
  editor: LexicalEditor,
  insert: (files: File[], place: Place) => void,
  takesImages: () => boolean
) {
  const accept = (files: File[]) => {
    if (!editor.isEditable()) return false;
    const images = takesImages()
      ? files.filter((file) => file.type.startsWith('image/'))
      : [];
    if (images.length === files.length) return false;
    // Pictures in a mixed drop become pictures, unless none are offered here.
    const isSent =
      images.length > 0 && editor.dispatchCommand(DRAG_DROP_PASTE, images);
    const others = isSent
      ? files.filter((file) => !images.includes(file))
      : files;
    if (!others.some((file) => takesFile(editor, file))) return isSent;
    insert(others, {
      selection: $getSelection()?.clone() ?? null,
      isAfterPictures: isSent,
    });
    return true;
  };
  return mergeRegister(
    // Before the images, which would take their part of a mixed drop and stop.
    editor.registerCommand(DRAG_DROP_PASTE, accept, COMMAND_PRIORITY_NORMAL),
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        const [, files, hasText] = eventFiles(event);
        if (hasText || !accept(files)) return false;
        event.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_NORMAL
    ),
    ...[VideoNode, FileNode]
      .filter((node) => hasFileNode(editor, node))
      .map((node) =>
        editor.registerMutationListener(node, settleReturningBlocks(editor))
      )
  );
}

/** Connects the picker, dropped and pasted files and the network to uploads. */
export default function FileUploads({
  uploader,
  images,
  onReady,
}: {
  uploader: FileUploader;
  /** Images have their own upload, so leave them alone. */
  images: boolean;
  onReady: (ready: boolean) => void;
}) {
  const editor = useEditorComposer();
  const latest = useLatest({ uploader, images });
  const bind = useCallback(
    (input: HTMLInputElement | null) => {
      if (!input) return;
      let saved: BaseSelection | null = null;
      const insert = (files: File[], place: Place) =>
        insertFiles(editor, files, latest.current.uploader, place);
      const picked = () => {
        const files = [...(input.files ?? [])];
        input.value = '';
        insert(files, { selection: saved });
        editor.focus();
      };
      const closed = () => editor.focus();
      const online = () => retryOfflineUploads(editor);
      input.addEventListener('change', picked);
      input.addEventListener('cancel', closed);
      window.addEventListener('online', online);
      const stop = mergeRegister(
        registerFiles(editor, insert, () => latest.current.images),
        editor.registerCommand(
          PICK_FILES_COMMAND,
          ({ kind, selection }) => {
            if (!editor.isEditable()) return false;
            saved = selection?.clone() ?? null;
            input.accept = kind === 'video' ? 'video/*' : '';
            input.click();
            return true;
          },
          COMMAND_PRIORITY_LOW
        )
      );
      onReady(true);
      return () => {
        onReady(false);
        stop();
        input.removeEventListener('change', picked);
        input.removeEventListener('cancel', closed);
        window.removeEventListener('online', online);
        stopUploads(editor);
      };
    },
    [editor, latest, onReady]
  );
  return (
    <input
      ref={bind}
      type="file"
      multiple
      hidden
      aria-hidden="true"
      tabIndex={-1}
      data-editor-file-input=""
    />
  );
}
