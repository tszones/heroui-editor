import { BlockList } from './block-list.ts';
import { entityNodes } from './draft-entities.ts';
import { type DraftContext, readLine } from './draft-inline.ts';
import type { DraftBlock, DraftEntity } from './draft-source.ts';
import type { ListEntry } from './list.ts';
import {
  codeBlock,
  divider,
  heading,
  lineBreak,
  paragraph,
  quote,
  text,
} from './nodes.ts';
import {
  type BlockLook,
  blockLook,
  isRecord,
  type JsonNode,
  type MigrationContext,
} from './types.ts';

type Settings = Record<string, unknown>;

const levels = ['one', 'two', 'three', 'four', 'five', 'six'];
const listKinds: Record<string, ListEntry['kind']> = {
  'unordered-list-item': 'bullet',
  'ordered-list-item': 'number',
  'checkable-list-item': 'check',
  'todo-list-item': 'check',
  'task-list-item': 'check',
  todo: 'check',
};
const isPlain = (type: string) =>
  /^(?:unstyled|paragraph|section|article|)$/.test(type);
const isCode = (type: string) => /^code(?:-block)?$/.test(type);
const isQuote = (type: string) =>
  /^(?:blockquote|pullquote|block-quote-caption)$/.test(type);
const isDivider = (type: string) =>
  /^(?:atomic:break|section-break|divider|horizontal-rule|hr)$/.test(type);

const alignNames = [
  'text-align',
  'textAlign',
  'textAlignment',
  'alignment',
  'align',
];
const usedNames = new Set([
  ...alignNames,
  'checked',
  'direction',
  'textDirection',
  // X repeats the links, names and tags of the text here.
  'urls',
  'mentions',
  'hashtags',
  'cashtags',
]);

const typeOf = (block: DraftBlock) => String(block.type ?? 'unstyled').trim();
const settingsOf = (block: DraftBlock): Settings =>
  isRecord(block.data) ? block.data : {};

function lookOf(block: DraftBlock): BlockLook {
  const data = settingsOf(block);
  const align = alignNames.map((name) => data[name]).find(Boolean);
  const direction = data.direction ?? data.textDirection;
  return blockLook(align, 0, String(direction).toLowerCase());
}

/** Reads the blocks of one document, top to bottom. */
export class DraftReader {
  private out = new BlockList();
  private quoted: JsonNode | undefined;
  private code: { type: string; language: string; lines: string[] } | null =
    null;

  constructor(private context: DraftContext) {}

  read(blocks: readonly DraftBlock[]): JsonNode[] {
    this.blocks(blocks, 'blocks', 0);
    this.closeCode();
    this.out.endList();
    return this.out.blocks;
  }

  private blocks(blocks: readonly DraftBlock[], path: string, level: number) {
    blocks.forEach((block, index) => {
      const at = `${path}[${index}]`;
      const nested = Array.isArray(block.children) ? block.children : [];
      // A block with children is only their frame, unless it has words.
      if (block.text || !nested.length) this.block(block, at, level);
      const isItem = typeOf(block) in listKinds;
      this.blocks(nested, `${at}.children`, isItem ? level + 1 : level);
    });
  }

  private closeCode() {
    if (!this.code) return;
    const { lines, language } = this.code;
    this.code = null;
    this.out.add(codeBlock(lines.join('\n'), language));
  }

  private block(block: DraftBlock, at: string, level: number) {
    const type = typeOf(block);
    if (isCode(type)) return this.codeLine(block, type, at);
    this.closeCode();
    const kind = listKinds[type];
    if (kind) return this.item(block, kind, at, level);
    this.out.endList();
    if (!isQuote(type)) this.quoted = undefined;
    if (isDivider(type)) return this.out.add(divider());
    if (/^(?:atomic|image|media|video)\b/i.test(type))
      return this.atomic(block, type, at);
    this.textBlock(block, type, at);
  }

  /** Every line of code is a block of its own in Draft.js. */
  private codeLine(block: DraftBlock, type: string, at: string) {
    const { language, lang, syntax } = settingsOf(block);
    const name = String(language ?? lang ?? syntax ?? '');
    for (const { style } of block.inlineStyleRanges ?? [])
      if (!/^code$/i.test(style))
        this.context.report.add('text-format removed', { style }, at);
    if (this.code?.type !== type || this.code.language !== name) {
      this.closeCode();
      this.out.endList();
      this.quoted = undefined;
      this.code = { type, language: name, lines: [] };
    }
    this.code.lines.push(block.text ?? '');
  }

  private item(
    block: DraftBlock,
    kind: ListEntry['kind'],
    at: string,
    level: number
  ) {
    this.quoted = undefined;
    this.settings(block, at);
    const entry: ListEntry = {
      ...lookOf(block),
      kind,
      level: level + Math.min(20, Math.max(0, Number(block.depth) || 0)),
      checked: settingsOf(block).checked === true,
      children: [],
    };
    this.out.item(entry);
    for (const run of readLine(block, at, this.context)) {
      if ('block' in run) this.out.add(run.block);
      else if (this.out.lastItem === entry) entry.children.push(...run.inline);
      else this.out.add(paragraph(run.inline));
    }
  }

  private textBlock(block: DraftBlock, type: string, at: string) {
    const level = levels.indexOf(type.replace(/^header-/, '')) + 1;
    const isKnown = level > 0 || isPlain(type) || isQuote(type);
    if (!isKnown) {
      const own = this.context.options.convertEmbed?.(type, block);
      if (own)
        return this.out.add(
          typeof own === 'string' ? paragraph(text(own)) : (own as JsonNode)
        );
      this.context.report.add('block-format removed', { type }, at);
    }
    this.settings(block, at);
    const look = lookOf(block);
    const runs = readLine(block, at, this.context);
    this.out.runs(runs, (children) => {
      if (level > 0) return heading(level, children, look);
      return isQuote(type) ? quote(children, look) : paragraph(children, look);
    });
    if (isQuote(type)) this.joinQuote();
  }

  /** Enter starts a new block in a quote too, so neighbors are one quote. */
  private joinQuote() {
    const { blocks } = this.out;
    const last = blocks.at(-1);
    const before = blocks.at(-2);
    if (
      last?.type === 'quote' &&
      before?.type === 'quote' &&
      before === this.quoted &&
      before.format === last.format
    ) {
      before.children?.push(lineBreak(), ...(last.children ?? []));
      blocks.pop();
      return;
    }
    this.quoted = last?.type === 'quote' ? last : undefined;
  }

  /** An image, a player or a custom block. Its text is only a placeholder. */
  private atomic(block: DraftBlock, type: string, at: string) {
    const { context } = this;
    const entities = (block.entityRanges ?? []).flatMap(
      ({ key }) => context.entities.get(String(key)) ?? []
    );
    if (!entities.length) entities.push(this.ownEntity(block, type));
    else this.settings(block, at);
    for (const entity of entities) this.entity(entity, at, context);
    const words = block.text ?? '';
    if (/[\p{L}\p{N}]/u.test(words))
      this.out.add(paragraph(text(words), lookOf(block)));
  }

  /** Megadraft and medium-draft keep the settings on the block itself. */
  private ownEntity(block: DraftBlock, type: string): DraftEntity {
    const { type: own, ...data } = settingsOf(block);
    const name = type.replace(/^atomic:?/, '');
    return { type: typeof own === 'string' ? own : name || type, data };
  }

  private entity(entity: DraftEntity, at: string, context: MigrationContext) {
    const found = entityNodes(entity, '', false, at, context);
    if (typeof found === 'string') this.out.add(paragraph(text(found)));
    else this.out.add(...(found ?? []));
  }

  private settings(block: DraftBlock, at: string) {
    for (const [name, value] of Object.entries(settingsOf(block))) {
      const isEmpty =
        value === null ||
        value === '' ||
        value === false ||
        (typeof value === 'object' && Object.keys(value).length === 0);
      if (!usedNames.has(name) && !isEmpty && value !== undefined)
        this.context.report.add('block-format removed', { [name]: value }, at);
    }
  }
}
