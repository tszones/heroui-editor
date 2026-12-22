import { BlockList } from './block-list.ts';
import { type BlockNoteColors, readBlockNoteText } from './blocknote-inline.ts';
import { type BlockNoteBlock, plainText } from './blocknote-props.ts';
import {
  callout,
  columns,
  frameKind,
  isColumn,
  section,
  settingsOf,
} from './frames.ts';
import { heading, paragraph } from './nodes.ts';
import { blockLook, type JsonNode, type MigrationContext } from './types.ts';

type Read = (
  blocks: readonly BlockNoteBlock[],
  path: string,
  colors: BlockNoteColors
) => JsonNode[];

/** Callouts, columns, toggles and toggle headings, with the blocks in them. */
export function readBlockNoteFrame(
  block: BlockNoteBlock,
  props: Record<string, unknown>,
  colors: BlockNoteColors,
  at: string,
  context: MigrationContext,
  read: Read
): JsonNode[] | undefined {
  const { type, content, children = [] } = block;
  const kind = type === 'heading' ? 'section' : frameKind(type);
  if (!kind || typeof props.code === 'string') return undefined;
  const { textColor, backgroundColor, textAlignment, ...rest } = props;
  const inside = () => read(children, at + '.children', colors);
  if (kind === 'columns') {
    if (!children.length || !children.every((child) => isColumn(child.type)))
      return undefined;
    const lanes = children.map((child, index) => ({
      settings: settingsOf(child.props),
      blocks: read(
        child.children ?? [],
        `${at}.children[${index}].children`,
        colors
      ),
    }));
    return columns(type, rest, lanes, at, context);
  }
  const { text, level, isToggleable, ...settings } = rest;
  const written = plainText(content) ? content : text;
  if (written !== text && text) settings.text = text;
  if (!written && !children.length) return undefined;
  const lines = new BlockList();
  if (written)
    lines.runs(
      readBlockNoteText(written, colors, at + '.content', context),
      (nodes) =>
        type === 'heading'
          ? heading(Number(level) || 1, nodes, blockLook(textAlignment))
          : paragraph(nodes, blockLook(textAlignment))
    );
  if (kind === 'callout') {
    const blocks = [...lines.blocks, ...inside()];
    return [callout(type, settings, blocks, at, context)];
  }
  return [section(type, settings, lines.blocks, inside(), at, context)];
}
