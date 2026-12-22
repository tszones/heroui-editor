import { ImageToolbar } from './image-toolbar.tsx';
import { useImageToolbar } from './image-toolbar-context.ts';
import {
  ImageAlignButtons,
  ImageAltButton,
  ImageCaptionButton,
  ImageDeleteButton,
  ImageDownloadButton,
  ImageLinkButton,
  ImageOpenLinkButton,
  ImageReplaceButton,
  ImageRowButton,
  ImageStyleButton,
} from './image-toolbar-controls.tsx';
import {
  ImageAlignMenu,
  ImageMoreMenu,
  ImageWidthMenu,
} from './image-toolbar-menus.tsx';
import { ToolbarDivider } from './toolbar-groups.tsx';

/** Below this width the lesser controls move into menus. */
const FULL_WIDTH = 702;

function AllControls() {
  const { can } = useImageToolbar();
  return (
    <>
      <ImageAlignButtons />
      {can.align ? <ToolbarDivider /> : null}
      <ImageWidthMenu />
      <ImageRowButton />
      <ImageStyleButton />
      {can.width || can.row || can.style ? <ToolbarDivider /> : null}
      <ImageCaptionButton />
      <ImageAltButton />
      <ImageLinkButton />
      <ImageOpenLinkButton />
      <ToolbarDivider />
      <ImageReplaceButton />
      <ImageDownloadButton />
      <ImageDeleteButton />
    </>
  );
}

function FewControls() {
  return (
    <>
      <ImageAlignMenu />
      <ImageWidthMenu />
      <ImageCaptionButton />
      <ImageLinkButton />
      <ImageDeleteButton />
      <ImageMoreMenu />
    </>
  );
}

function Controls() {
  const { availableWidth } = useImageToolbar();
  return availableWidth < FULL_WIDTH ? (
    <div className="flex items-center">
      <FewControls />
    </div>
  ) : (
    <div className="flex items-center gap-0.5">
      <AllControls />
    </div>
  );
}

/** The built-in image toolbar. */
export default function DefaultImageToolbar() {
  return (
    <ImageToolbar
      data-editor-overlay=""
      className="rounded-xl border border-separator bg-overlay p-1 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))]"
    >
      <Controls />
    </ImageToolbar>
  );
}
