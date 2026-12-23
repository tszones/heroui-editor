import {
  $createFileNode,
  $createVideoNode,
  Editor,
  type EditorFile,
  type EditorVideo,
  FileNode,
  type FileUploader,
  getPendingUploads,
  type SerializedFileNode,
  type SerializedVideoNode,
  UploadError,
  VideoNode,
} from 'heroui-editor';
import { $getRoot, $insertNodes } from 'heroui-editor/runtime';
import { editor, show } from './your-app.ts';

// #region FileUploader
export const uploadFile: FileUploader = async (file, signal) => {
  const body = new FormData();
  body.append('file', file);
  const response = await fetch('/api/files', { method: 'POST', body, signal });
  return (await response.json()).url;
};

export const editorWithFiles = <Editor uploadFile={uploadFile} />;
// #endregion

// #region UploadError
export const uploadSmall: FileUploader = async (file, signal, onProgress) => {
  if (file.size > 20_000_000) throw new UploadError('Use a file under 20 MB.');
  return uploadFile(file, signal, onProgress);
};
// #endregion

// #region getPendingUploads
export function warnBeforeLeaving(event: BeforeUnloadEvent) {
  if (getPendingUploads(editor) > 0) event.preventDefault();
}
// #endregion

// #region $createFileNode EditorFile
const price: EditorFile = {
  src: 'https://example.com/prices.pdf',
  name: 'Prices.pdf',
  size: 48_200,
};
editor.update(() => $insertNodes([$createFileNode(price)]));
// #endregion

// #region FileNode
editor.read(() => {
  for (const node of $getRoot().getChildren())
    if (node instanceof FileNode) show(node.getFile().name);
});
// #endregion

// #region $createVideoNode EditorVideo
const tour: EditorVideo = {
  src: 'https://example.com/tour.mp4',
  name: 'Tour.mp4',
  width: 1280,
  height: 720,
};
editor.update(() => $insertNodes([$createVideoNode(tour)]));
// #endregion

// #region VideoNode
editor.update(() => {
  for (const node of $getRoot().getChildren())
    if (node instanceof VideoNode) node.setLayout({ displayWidth: 60 });
});
// #endregion

// #region SerializedFileNode SerializedVideoNode
export const addressOf = (node: SerializedFileNode | SerializedVideoNode) =>
  node.src;
// #endregion
