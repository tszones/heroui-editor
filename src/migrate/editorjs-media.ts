import { BlockList } from './block-list.ts';
import {
  addressOf,
  type EditorJsBlock,
  type EditorJsKind,
  settings,
  wordsOf,
} from './editorjs-props.ts';
import { readHtml } from './html-inline.ts';
import { decodeEntities } from './html-parse.ts';
import { file, image, video } from './media.ts';
import { paragraph } from './nodes.ts';
import { table } from './table.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

const plain = (value: unknown) =>
  decodeEntities(wordsOf(value).replace(/<[^>]*>/g, ''));

export function readEditorJsTable(
  data: Record<string, unknown>,
  at: string,
  context: MigrationContext
): JsonNode[] {
  const content = Array.isArray(data.content) ? data.content : [];
  const rest = settings(data, ['content', 'withHeadings']);
  if (rest.length)
    context.report.add('table-layout removed', Object.fromEntries(rest), at);
  const rows = content.map((row: unknown, y) =>
    (Array.isArray(row) ? row : []).map((cell: unknown, x) => {
      const list = new BlockList();
      const place = `${at}.data.content[${y}][${x}]`;
      list.runs(readHtml(wordsOf(cell), place, context), (nodes) =>
        paragraph(nodes)
      );
      const isHeader = y === 0 && String(data.withHeadings) === 'true';
      return {
        header: isHeader ? ('row' as const) : null,
        blocks: list.blocks,
      };
    })
  );
  return rows.length ? [table(rows, at, context)] : [];
}

/** Images and players. A preview card, a sound or a file becomes a link. */
export function readEditorJsMedia(
  kind: EditorJsKind,
  { type, data }: EditorJsBlock,
  at: string,
  context: MigrationContext
): JsonNode[] {
  const address = addressOf(data);
  if (kind === 'image' || kind === 'video' || kind === 'embed') {
    const alt = plain(data.alt) || plain(data.caption);
    const found =
      kind === 'image'
        ? image(address, alt, at, context)
        : video(address, at, context);
    if (!found) return [];
    const used = ['file', 'url', 'src', 'source', 'embed', 'alt', 'caption'];
    // Every embed has the size of its service, not one that somebody chose.
    if (kind === 'embed') used.push('service', 'width', 'height');
    const rest = settings(data, used);
    if (rest.length)
      context.report.add('media-layout removed', Object.fromEntries(rest), at);
    return [found];
  }
  const meta = isRecord(data.meta) ? data.meta : {};
  const details = isRecord(data.file) ? data.file : data;
  const label = plain(data.title) || plain(meta.title) || plain(details.name);
  const url = decodeEntities(wordsOf(data.link)) || address;
  const found = file(type, url, label, at, context, data);
  return found ? [found] : [];
}
