import { fileClasses, videoBox, videoClasses } from './block-classes.ts';
import { FileLink } from './file-link.tsx';
import {
  type EditorVideo,
  fileBytes,
  fileName,
  fileSource,
  videoDisplayWidth,
  videoSource,
} from './file-source.ts';
import { imageSize } from './image-source.ts';
import type { Render } from './reader-scope.ts';

const figure = 'my-3 first:mt-0 last:mb-0';

/** A file without an address was still uploading when the document was saved. */
export const renderFile: Render = ({ node }) => {
  const src = fileSource(node.src);
  if (!src) return null;
  const file = { src, name: fileName(node.name), size: fileBytes(node.size) };
  return (
    <figure className={figure}>
      <div className="rounded-lg">
        <div className={fileClasses.box}>
          <FileLink file={file} />
        </div>
      </div>
    </figure>
  );
};

export const renderVideo: Render = ({ node }) => {
  const src = videoSource(node.src);
  if (!src) return null;
  const video: EditorVideo = {
    src,
    name: fileName(node.name),
    ...imageSize(node.width, node.height),
    displayWidth: videoDisplayWidth(node.displayWidth),
  };
  const { width, aspectRatio } = videoBox(video);
  return (
    <figure className={figure}>
      <div className={`${videoClasses.frame} rounded-lg`} style={{ width }}>
        {/* biome-ignore lint/a11y/useMediaCaption: The writer's file may have captions inside; there is no separate track to offer. */}
        <video
          controls
          playsInline
          preload="metadata"
          src={src}
          aria-label={video.name || undefined}
          style={{ aspectRatio }}
          className={videoClasses.video}
        />
      </div>
    </figure>
  );
};
