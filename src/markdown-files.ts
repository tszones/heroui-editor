import type { MultilineElementTransformer } from '@lexical/markdown';
import { $getEditor } from 'lexical';
import { hasFileNode } from './file-commands.ts';
import { $createFileNode, FileNode } from './file-node.tsx';
import { fileSource, videoSource } from './file-source.ts';
import { $createVideoNode, VideoNode } from './video-node.tsx';

const escapeText = (text: string) => text.replace(/[[\]\\<]/g, '\\$&');
const escapeUrl = (url: string) =>
  url.replaceAll(' ', '%20').replaceAll('(', '%28').replaceAll(')', '%29');

/**
 * A link on a line of its own whose title says what the file is:
 * `[plan.pdf](/files/plan.pdf "attachment 48213 bytes")` and
 * `[demo.mp4](/files/demo.mp4 "video 1280x720 50%")`. Every other Markdown
 * reader shows a normal link.
 */
export const fileTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [],
  regExpStart:
    /^\[((?:\\.|[^\]\\])*)\]\((\S+) "(attachment|video)(?: (\d+) bytes)?(?: (\d+)x(\d+))?(?: (\d+)%)?"\)\s*$/,
  replace: () => false,
  handleImportAfterStartMatch({ rootNode, startMatch, startLineIndex }) {
    const [, text, url, kind, bytes, width, height, percent] = startMatch;
    const isVideo = kind === 'video';
    const src = isVideo ? videoSource(url) : fileSource(url);
    if (!src || !hasFileNode($getEditor(), isVideo ? VideoNode : FileNode))
      return null;
    const name = text.replace(/\\([[\]\\<])/g, '$1');
    rootNode.append(
      isVideo
        ? $createVideoNode({
            src,
            name,
            width: Number(width),
            height: Number(height),
            displayWidth: Number(percent),
          })
        : $createFileNode({
            src,
            name,
            size: bytes ? Number(bytes) : undefined,
          })
    );
    return [true, startLineIndex];
  },
  export(node) {
    if (node instanceof VideoNode) {
      const { src, name, width, height, displayWidth } = node.getVideo();
      const size = width && height ? ` ${width}x${height}` : '';
      const shown = displayWidth ? ` ${displayWidth}%` : '';
      return src
        ? `[${escapeText(name || 'video')}](${escapeUrl(src)} "video${size}${shown}")`
        : '';
    }
    if (!(node instanceof FileNode)) return null;
    const { src, name, size } = node.getFile();
    const bytes = size === undefined ? '' : ` ${size} bytes`;
    return src
      ? `[${escapeText(name)}](${escapeUrl(src)} "attachment${bytes}")`
      : '';
  },
};
