import { BlockList } from './block-list.ts';
import { type BlockNoteColors, readBlockNoteText } from './blocknote-inline.ts';
import { type BlockNoteBlock, plainText } from './blocknote-props.ts';
import { isInline } from './inline.ts';
import { codeBlock, paragraph, text } from './nodes.ts';
import { blockLook, type JsonNode, type MigrationContext } from './types.ts';

/** What `convertEmbed` made of a block, if it made something. */
export function convertedBlockNote(
  { type, content }: BlockNoteBlock,
  props: Record<string, unknown>,
  depth: number,
  { options }: MigrationContext
): JsonNode[] | undefined {
  const value = plainText(content) ? { props, content } : props;
  const found = options.convertEmbed?.(type, value);
  if (!found) return undefined;
  const nodes =
    typeof found === 'string' ? text(found) : ([found].flat() as JsonNode[]);
  return nodes.every(isInline) ? [paragraph(nodes, { indent: depth })] : nodes;
}

/** A block the editor does not know: its text stays, its frame does not. */
export function readBlockNoteCustom(
  { type, content, children }: BlockNoteBlock,
  props: Record<string, unknown>,
  colors: BlockNoteColors,
  depth: number,
  at: string,
  context: MigrationContext
): JsonNode[] {
  const words = plainText(content);
  const code = typeof props.code === 'string' ? props.code : '';
  const written = typeof props.text === 'string' ? props.text : '';
  if (/^mermaid/i.test(type) && (words || code)) {
    if (depth) context.report.add('block-format changed', type, at);
    return [codeBlock(words || code, 'mermaid')];
  }
  if (!(words || code || written || children?.length)) {
    context.report.add('embed removed', { [type]: props }, at);
    return [];
  }
  const frame = { ...props };
  if (code) delete frame.code;
  if (!words) delete frame.text;
  context.report.add('block-format removed', { type, props: frame }, at);
  const out = new BlockList();
  if (code) out.add(codeBlock(code, String(props.language ?? '')));
  if (words || written)
    out.runs(
      readBlockNoteText(
        words ? content : written,
        colors,
        at + '.content',
        context
      ),
      (nodes) => paragraph(nodes, blockLook(props.textAlignment, depth))
    );
  return out.blocks;
}
