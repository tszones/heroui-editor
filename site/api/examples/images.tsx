import {
  type BlockStyleOf,
  BlockStylePreview,
  Editor,
  type EditorImage,
  ImageAlignButtons,
  ImageAlignMenu,
  ImageAltButton,
  ImageCaptionButton,
  ImageDeleteButton,
  ImageDownloadButton,
  type ImageLightboxState,
  ImageLinkButton,
  ImageMoreMenu,
  ImageOpenLinkButton,
  ImageReplaceButton,
  ImageRowButton,
  ImageStyleButton,
  ImageToolbar,
  type ImageToolbarPlacement,
  type ImageUploadItem,
  type ImageUploadsOptions,
  type ImageWidth,
  ImageWidthMenu,
  imageBox,
  insertImage,
  type NewImage,
  useImageLightbox,
  useImageToolbar,
  useImageUploads,
} from 'heroui-editor';
import type { LexicalEditor } from 'heroui-editor/runtime';
import { editor } from './your-app.ts';

// #region insertImage NewImage
const photo: NewImage = {
  src: 'https://example.com/pier.jpg',
  altText: 'A pier at sunrise',
  caption: 'Early morning',
};
insertImage(editor, photo);
// #endregion

// #region EditorImage
export const describe = (image: EditorImage) =>
  `${image.altText}, ${image.displayWidth ?? 'original size'}`;
// #endregion

// #region ImageToolbar ImageToolbarProps
export const editorWithImageTools = (
  <Editor
    imageToolbar={
      <ImageToolbar className="bg-overlay p-1" placement="below">
        <ImageAlignButtons />
        <ImageWidthMenu />
        <ImageDeleteButton />
      </ImageToolbar>
    }
  />
);
// #endregion

// #region ImageToolbarPlacement
export const placement: ImageToolbarPlacement = 'inside';
// #endregion

// #region ImageAlignButtons ImageAlignMenu
export const alignTools = (
  <ImageToolbar className="bg-overlay p-1">
    {({ availableWidth }) =>
      availableWidth > 360 ? <ImageAlignButtons /> : <ImageAlignMenu />
    }
  </ImageToolbar>
);
// #endregion

// #region ImageWidthMenu ImageCaptionButton ImageAltButton ImageLinkButton ImageOpenLinkButton ImageReplaceButton ImageDownloadButton ImageStyleButton ImageDeleteButton
export const allTools = (
  <ImageToolbar className="bg-overlay p-1">
    <ImageWidthMenu />
    <ImageCaptionButton />
    <ImageAltButton />
    <ImageLinkButton />
    <ImageOpenLinkButton />
    <ImageReplaceButton />
    <ImageDownloadButton />
    <ImageStyleButton />
    <ImageDeleteButton />
  </ImageToolbar>
);
// #endregion

// #region ImageRowButton
export const rowTools = (
  <ImageToolbar className="bg-overlay p-1">
    <ImageRowButton />
    <ImageWidthMenu />
  </ImageToolbar>
);
// #endregion

// #region ImageMoreMenu
export const shortTools = (
  <ImageToolbar className="bg-overlay p-1">
    <ImageAlignMenu />
    <ImageMoreMenu />
  </ImageToolbar>
);
// #endregion

// #region useImageToolbar ImageToolbarState ImageAlign
/** Place it inside `ImageToolbar`. */
export function CenterButton() {
  const { image, setAlign } = useImageToolbar();
  return (
    <button
      type="button"
      aria-pressed={image.align === 'center'}
      onClick={() => setAlign('center')}
    >
      Center
    </button>
  );
}
// #endregion

// #region ImageWidth
export const widths: ImageWidth[] = [50, 100, 'wide', 'full'];
// #endregion

// #region useImageUploads ImageUploadsState
export function Uploads({ editor }: { editor: LexicalEditor }) {
  const { items, retry } = useImageUploads(editor);
  return items.map((item) => (
    <button key={item.key} type="button" onClick={() => retry(item.key)}>
      {uploadText(item)}
    </button>
  ));
}
// #endregion

// #region ImageUploadsOptions
const forFourSeconds: ImageUploadsOptions = { dismissAfter: 4000 };
export const useRecentUploads = (editor: LexicalEditor) =>
  useImageUploads(editor, forFourSeconds).items;
// #endregion

// #region ImageUploadItem
export const uploadText = ({ name, status, progress = 0 }: ImageUploadItem) =>
  status === 'uploading' ? `${name} ${Math.round(progress * 100)}%` : name;
// #endregion

// #region useImageLightbox ImageLightboxState
/** Place it in the `Footer` of an image style. */
export function EnlargeButton() {
  const { open, element }: ImageLightboxState = useImageLightbox();
  return (
    <>
      <button type="button" onClick={(event) => open(event.currentTarget)}>
        Enlarge
      </button>
      {element}
    </>
  );
}
// #endregion

// #region imageBox
export const framedImage: BlockStyleOf<'image'> = {
  block: 'image',
  id: 'framed',
  label: 'Framed',
  className: `${imageBox} rounded-2xl border border-border p-3`,
  preview: (
    <BlockStylePreview>
      <path d="M4 4h38v24H4zM10 24h26" />
    </BlockStylePreview>
  ),
};
// #endregion
