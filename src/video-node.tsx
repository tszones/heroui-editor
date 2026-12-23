import {
  $applyNodeReplacement,
  type DOMConversionMap,
  type DOMExportOutput,
  type NodeKey,
  type SerializedLexicalNode,
  type SerializedPartial,
} from 'lexical';
import { videoBox, videoClasses } from './block-classes.ts';
import { demandPart } from './demand-part.tsx';
import { demandStore } from './demand-store.ts';
import {
  type EditorVideo,
  fileName,
  videoDisplayWidth,
  videoSource,
} from './file-source.ts';
import { imageSize } from './image-source.ts';
import { UploadedNode } from './uploaded-node.ts';

export type SerializedVideoNode = SerializedLexicalNode &
  EditorVideo & { upload?: string };

type VideoLayout = Pick<EditorVideo, 'width' | 'height' | 'displayWidth'>;

// Documents without videos never download the player.
const VideoView = demandPart(
  demandStore(() => import('./video-view.tsx')),
  (part) => part.default,
  {
    name: ({ slash }, { video }) => video.name || slash.video,
    placeholder: ({ video }) => (
      <div className={videoClasses.frame} style={videoBox(video)} />
    ),
  }
);

/** A video file with the browser's own controls. */
export class VideoNode extends UploadedNode {
  __layout: VideoLayout;

  static getType() {
    return 'video';
  }
  static clone(node: VideoNode) {
    return new VideoNode(
      node.__src,
      node.__name,
      node.__upload,
      node.__layout,
      node.__key
    );
  }
  constructor(
    src = '',
    name = '',
    upload = '',
    layout: VideoLayout = {},
    key?: NodeKey
  ) {
    super(videoSource(src), name, upload, key);
    this.__layout = layout;
  }
  /** An address that may not be loaded changes nothing. */
  override setSource(src: string): this {
    const checked = videoSource(src);
    return checked ? super.setSource(checked) : this;
  }
  static importJSON(data: SerializedPartial<SerializedVideoNode>) {
    return $createVideoNode(
      { ...data, src: data.src ?? '', name: data.name ?? '' },
      data.upload
    ).updateFromJSON(data);
  }
  exportJSON(): SerializedVideoNode {
    const upload = this.getUpload();
    return {
      ...super.exportJSON(),
      ...this.getVideo(),
      ...(upload ? { upload } : {}),
    };
  }
  static importDOM(): DOMConversionMap {
    return {
      video: () => ({ priority: 0, conversion: convertVideo }),
    };
  }
  exportDOM(): DOMExportOutput {
    const { src, name, width, height, displayWidth } = this.getVideo();
    if (!src) return { element: null };
    const element = document.createElement('video');
    element.setAttribute('src', src);
    element.setAttribute('controls', '');
    element.setAttribute('preload', 'metadata');
    if (name) element.setAttribute('title', name);
    if (width && height) {
      element.setAttribute('width', String(width));
      element.setAttribute('height', String(height));
    }
    element.style.width = `${displayWidth ?? 100}%`;
    element.style.height = 'auto';
    return { element };
  }
  getVideo(): EditorVideo {
    const node = this.getLatest();
    return { src: node.__src, name: node.__name, ...node.__layout };
  }
  setLayout(layout: VideoLayout): this {
    const node = this.getWritable();
    node.__layout = videoLayout({ ...node.__layout, ...layout });
    return node;
  }
  decorate() {
    const video = this.getVideo();
    return (
      <VideoView nodeKey={this.__key} video={video} upload={this.getUpload()} />
    );
  }
}

function videoLayout(video: VideoLayout): VideoLayout {
  const displayWidth = videoDisplayWidth(video.displayWidth);
  return {
    ...imageSize(video.width, video.height),
    ...(displayWidth ? { displayWidth } : {}),
  };
}

/** `upload` is the id of a running upload, for a video without an address yet. */
export function $createVideoNode(
  video: EditorVideo,
  upload?: string
): VideoNode {
  return $applyNodeReplacement(
    new VideoNode(
      videoSource(video.src),
      fileName(video.name),
      fileName(upload),
      videoLayout(video)
    )
  );
}

function convertVideo(element: HTMLElement) {
  const source =
    element.getAttribute('src') ??
    element.querySelector('source')?.getAttribute('src');
  const src = videoSource(source);
  const percent = /^([\d.]+)%$/.exec(element.style.width)?.[1];
  return {
    node: src
      ? $createVideoNode({
          src,
          name: element.getAttribute('title') ?? '',
          displayWidth: percent ? Number(percent) : undefined,
          ...imageSize(
            element.getAttribute('width'),
            element.getAttribute('height')
          ),
        })
      : null,
    // The text inside is for browsers without video.
    after: () => [],
  };
}
