import { file, image, video } from './media.ts';
import { paragraph } from './nodes.ts';
import { readSlateLine, slateText, slateUrl } from './slate-inline.ts';
import {
  isSlateNode,
  isSlateText,
  type SlateElement,
  type SlateNode,
  setting,
  slateKind,
  slateSettings,
} from './slate-nodes.ts';
import { blockLook, type JsonNode, type MigrationContext } from './types.ts';

const used = ['url', 'src', 'href', 'alt', 'caption', 'name', 'isUpload'];

/** The caption of Plate is a list of nodes. Others keep words or children. */
function captionOf(node: SlateElement): readonly SlateNode[] {
  const { caption } = node;
  if (Array.isArray(caption) && caption.every(isSlateNode))
    return caption.flatMap((part) =>
      isSlateText(part) ? [part] : part.children
    );
  if (typeof caption === 'string') return [{ text: caption }];
  return node.children;
}

/** Null when the node is not an image, a player or a file. */
export function readSlateMedia(
  node: SlateElement,
  at: string,
  context: MigrationContext
): JsonNode[] | null {
  const kind = slateKind(node);
  if (!/^(?:image|video|embed|file)$/.test(kind)) return null;
  const address = slateUrl(node);
  // Without an address, a `file` is somebody's own container.
  if (!address && kind === 'file') return null;
  const line = captionOf(node);
  const caption = line.map(slateText).join('');
  const name = setting(node, 'name', 'title');
  let found: JsonNode | null;
  if (kind === 'image')
    found = image(address, setting(node, 'alt') ?? caption, at, context);
  else if (kind === 'file')
    found = file(String(node.type), address, name ?? caption, at, context);
  else found = video(address, at, context);
  const rest = slateSettings(node, used);
  if (found && Object.keys(rest).length)
    context.report.add('media-layout removed', rest, at);
  const out = found ? [found] : [];
  if (caption.trim() && (kind !== 'file' || name))
    for (const run of readSlateLine(line, at, context))
      out.push(
        'block' in run
          ? run.block
          : paragraph(run.inline, blockLook(setting(node, 'align')))
      );
  return out;
}
