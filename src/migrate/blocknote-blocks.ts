import { BlockList } from './block-list.ts';
import { convertedBlockNote, readBlockNoteCustom } from './blocknote-custom.ts';
import { readBlockNoteFrame } from './blocknote-frames.ts';
import {
  type BlockNoteColors,
  isSet,
  readBlockNoteText,
} from './blocknote-inline.ts';
import {
  type BlockNoteBlock,
  isBlockNoteMedia,
  plainText,
  readBlockNoteMedia,
  reportBlockNoteProps,
} from './blocknote-props.ts';
import { readBlockNoteTable } from './blocknote-table.ts';
import type { ListEntry } from './list.ts';
import {
  codeBlock,
  divider,
  equation,
  heading,
  latexIn,
  paragraph,
  quote,
} from './nodes.ts';
import {
  blockLook,
  isRecord,
  type JsonNode,
  type MigrationContext,
} from './types.ts';

const listKinds: Record<string, ListEntry['kind']> = {
  bulletListItem: 'bullet',
  toggleListItem: 'bullet',
  numberedListItem: 'number',
  checkListItem: 'check',
};
/** The blocks BlockNote comes with. */
const own = new Set([
  ...Object.keys(listKinds),
  'paragraph',
  'heading',
  'quote',
  'table',
  'codeBlock',
  'divider',
  'image',
  'video',
  'audio',
  'file',
  'math',
]);
/** An empty formula is left out. One saved under another name is reported. */
const hasWords = (props: Record<string, unknown>) =>
  Object.entries(props).some(
    ([name, value]) =>
      typeof value === 'string' && isSet(value) && !/^(text|back)/.test(name)
  );
const isFormula = /^(?:math|equation|latex)(?:Block)?$|^blockMath$/i;
/** A block that only holds other blocks, which keep their place. */
const isFrame = (block: BlockNoteBlock) =>
  !own.has(block.type) && !plainText(block.content);

export class BlockNoteReader {
  private out = new BlockList();

  constructor(private context: MigrationContext) {}

  read(blocks: readonly BlockNoteBlock[]): JsonNode[] {
    this.level(blocks, 0, '', {});
    this.out.endList();
    return this.out.blocks;
  }

  /** Blocks under another block are one step further in, as on the old page. */
  private level(
    blocks: readonly BlockNoteBlock[],
    depth: number,
    path: string,
    outer: BlockNoteColors
  ) {
    blocks.forEach((block, index) => {
      const at = `${path}[${index}]`;
      const follows = blocks[index - 1]?.type === block.type;
      const props = isRecord(block.props) ? block.props : {};
      const colors = {
        textColor: isSet(props.textColor) ? props.textColor : outer.textColor,
        backgroundColor: isSet(props.backgroundColor)
          ? props.backgroundColor
          : outer.backgroundColor,
      };
      if (this.block(block, props, colors, depth, at, follows)) return;
      if (block.children?.length)
        this.level(
          block.children,
          isFrame(block) ? depth : depth + 1,
          at + '.children',
          colors
        );
    });
  }

  /** True when the blocks under this one are read as well. */
  private block(
    block: BlockNoteBlock,
    props: Record<string, unknown>,
    colors: BlockNoteColors,
    depth: number,
    at: string,
    follows: boolean
  ): boolean {
    const { type, content } = block;
    const isToggle = props.isToggleable === true && !!block.children?.length;
    if (type === 'toggleListItem' || (type === 'heading' && isToggle))
      return this.frame(block, props, colors, depth, at);
    const kind = listKinds[type];
    const look = blockLook(props.textAlignment, depth);
    const line = () =>
      readBlockNoteText(content, colors, at + '.content', this.context);
    if (kind) {
      reportBlockNoteProps(block, props, at, this.context);
      const start = Math.trunc(Number(props.start)) || 1;
      this.item(line(), {
        kind,
        level: depth,
        checked: props.checked === true,
        start: kind === 'number' && !follows ? start : undefined,
        align: look.align,
        children: [],
      });
    } else if (type === 'paragraph' || type === 'heading' || type === 'quote') {
      reportBlockNoteProps(block, props, at, this.context);
      this.out.runs(line(), (children) => {
        if (type === 'paragraph') return paragraph(children, look);
        if (type === 'quote') return quote(children, look);
        return heading(Number(props.level) || 1, children, look);
      });
    } else return this.atom(block, props, colors, depth, at);
    return false;
  }

  private frame(
    block: BlockNoteBlock,
    props: Record<string, unknown>,
    colors: BlockNoteColors,
    depth: number,
    at: string
  ): boolean {
    const found = readBlockNoteFrame(
      block,
      props,
      colors,
      at,
      this.context,
      (blocks, path, outer) => {
        const inside = new BlockNoteReader(this.context);
        inside.level(blocks, 0, path, outer);
        inside.out.endList();
        return inside.out.blocks;
      }
    );
    if (!found) return false;
    if (depth) this.context.report.add('block-format changed', block.type, at);
    this.out.add(...found);
    return true;
  }

  private item(runs: ReturnType<typeof readBlockNoteText>, entry: ListEntry) {
    this.out.item(entry);
    for (const run of runs) {
      if ('block' in run) this.out.add(run.block);
      else if (this.out.lastItem === entry) entry.children.push(...run.inline);
      else this.out.add(paragraph(run.inline, { indent: entry.level }));
    }
  }

  /** A block that is not a line of text. */
  private atom(
    block: BlockNoteBlock,
    props: Record<string, unknown>,
    colors: BlockNoteColors,
    depth: number,
    at: string
  ): boolean {
    const { type, content } = block;
    const latex = latexIn(props) ?? plainText(content).trim();
    if (depth && (own.has(type) || typeof props.code === 'string'))
      this.context.report.add('block-format changed', type, at);
    if (isRecord(content) && Array.isArray(content.rows)) {
      reportBlockNoteProps(block, props, at, this.context);
      this.out.add(
        readBlockNoteTable(
          content,
          at + '.content',
          this.context,
          (cell, own, cellAt) => {
            const color = isSet(own.textColor) ? own : colors;
            const look = { textColor: color.textColor };
            const list = new BlockList();
            list.runs(
              readBlockNoteText(cell, look, cellAt, this.context),
              (children) => paragraph(children, blockLook(own.textAlignment))
            );
            return list.blocks;
          }
        )
      );
    } else if (type === 'codeBlock') {
      reportBlockNoteProps(block, props, at, this.context);
      this.out.add(codeBlock(plainText(content), String(props.language ?? '')));
    } else if (type === 'divider') this.out.add(divider());
    else if (isBlockNoteMedia(type))
      this.out.add(...readBlockNoteMedia(block, props, at, this.context));
    else if (isFormula.test(type) && latex)
      this.out.add(equation(latex, false));
    else if (!isFormula.test(type) || hasWords(props))
      return this.custom(block, props, colors, depth, at);
    return false;
  }

  /** A block the editor does not know. */
  private custom(
    block: BlockNoteBlock,
    props: Record<string, unknown>,
    colors: BlockNoteColors,
    depth: number,
    at: string
  ): boolean {
    const own = convertedBlockNote(block, props, depth, this.context);
    if (own) {
      this.out.add(...own);
      return false;
    }
    if (this.frame(block, props, colors, depth, at)) return true;
    this.out.add(
      ...readBlockNoteCustom(block, props, colors, depth, at, this.context)
    );
    return false;
  }
}
