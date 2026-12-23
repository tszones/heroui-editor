import { createEntityId } from '../entity-id.ts';
import { BlockList } from '../migrate/block-list.ts';
import {
  codeBlock,
  divider,
  heading,
  lineBreak,
  element as node,
  paragraph,
  quote,
} from '../migrate/nodes.ts';
import type { BlockLook, JsonNode } from '../migrate/types.ts';
import type { SuggestedBlockType } from '../suggestion-types.ts';
import { acceptedOf, isBlank, toRuns, trimEnd, wordsOf } from './atoms.ts';
import { joinCaptions } from './captions.ts';
import type { DocxContext } from './context.ts';
import { ListReader } from './lists.ts';
import {
  blockLookOf,
  headingLevel,
  isCodeLine,
  type Paragraph,
  writeNumber,
} from './paragraph.ts';

/** One tab stop in Word, and one step of indentation in the editor. */
const indentStep = 720;

/** Contracts and newsletters put whole paragraphs in a heading style. */
const longestHeading = 200;

const blockTypes: SuggestedBlockType[] = ['h1', 'h2', 'h3', 'h4'];

/** Decides what every paragraph becomes, and collects the blocks. */
export class ParagraphWriter {
  private readonly list = new BlockList();
  private readonly lists: ListReader;
  private readonly captions = new Set<JsonNode>();
  private code: string[] | null = null;
  /** The quote that the next quoted paragraph goes on with. */
  private quote: { block: JsonNode; style: string } | null = null;

  constructor(private readonly context: DocxContext) {
    this.lists = new ListReader(context, this.list);
  }

  finish(): JsonNode[] {
    this.closeCode();
    this.list.endList();
    return joinCaptions(this.list.blocks, this.captions);
  }

  write(item: Paragraph) {
    const { context } = this;
    const { look, style, at } = item;
    if (look.pageBreakBefore && !style.paragraph.pageBreakBefore) {
      context.report.note('page-break changed', 'page', at);
      this.add(divider());
    }
    if (isCodeLine(item, context, this.code !== null)) {
      const atoms = acceptedOf(item.atoms);
      if (item.mark === 'delete' && !atoms.length) return;
      const words = wordsOf(atoms);
      // Some writers put a whole block of code in one paragraph.
      if (words.includes('\n')) this.closeCode();
      this.code ??= [];
      this.code.push(words);
      if (words.includes('\n')) this.closeCode();
    } else {
      this.closeCode();
      this.text(item);
    }
  }

  private text(item: Paragraph) {
    const { look, style, at, atoms } = item;
    const { report } = this.context;
    if (style.role === 'contents') {
      const words = wordsOf(atoms).trim();
      if (words) report.note('table-of-contents removed', words, at);
      return;
    }
    if (look.ruled && isBlank(atoms)) {
      this.add(divider());
      return;
    }
    const level = headingLevel(style, look);
    if (level) this.heading(item, level);
    else if (!this.lists.take(item)) this.plain(item);
    this.reportLayout(item);
  }

  private reportLayout({ look, at }: Paragraph) {
    const { report, styles } = this.context;
    const usual = styles.paragraph(undefined).paragraph;
    if ((look.firstLine ?? 0) > 0)
      report.note('paragraph-layout removed', 'first line indent', at);
    if (look.spaced && !usual.spaced)
      report.note('paragraph-layout removed', 'line and paragraph spacing', at);
  }

  /** Call before a block that is not a paragraph. */
  closeCode() {
    const lines = this.code;
    this.code = null;
    if (!lines) return;
    this.add(codeBlock(lines.join('\n').replace(/\n+$/, '')));
  }

  private heading(item: Paragraph, level: number) {
    const { context } = this;
    const { at, atoms } = item;
    writeNumber(item, context);
    if (isBlank(atoms)) {
      this.add(paragraph([]));
      return;
    }
    if (wordsOf(atoms).length > longestHeading) {
      this.plain(item);
      return;
    }
    if (level > 6)
      context.report.add('block-format removed', { heading: level }, at);
    this.put(
      item,
      (children, own) => heading(level, children, own),
      blockTypes[level - 1]
    );
  }

  private plain(item: Paragraph) {
    const { style, look, atoms } = item;
    if (style.role === 'quote' && !isBlank(atoms)) {
      this.quoted(item);
      return;
    }
    if (style.role === 'caption' && !isBlank(atoms)) {
      const own = blockLookOf(item, this.context);
      this.runs(item, (children) => {
        const caption = paragraph(children, own);
        this.captions.add(caption);
        return caption;
      });
      return;
    }
    const indent = Math.min(
      8,
      Math.round(Math.max(0, look.left ?? 0) / indentStep)
    );
    this.put(
      item,
      (children, own) => paragraph(children, { ...own, indent }),
      'paragraph'
    );
  }

  private quoted(item: Paragraph) {
    const { list } = this;
    const last =
      this.quote?.style === item.style.name ? this.quote.block : null;
    const own = blockLookOf(item, this.context);
    if (
      last &&
      last === list.blocks.at(-1) &&
      last.format === (own.align ?? '')
    ) {
      const [first, ...rest] = toRuns(item.atoms, this.assembly(item));
      if (first && 'inline' in first && !rest.length) {
        last.children?.push(lineBreak(), ...first.inline);
        return;
      }
    }
    this.put(item, (children) => quote(children, own), 'quote');
    const added = list.blocks.at(-1);
    this.quote =
      added?.type === 'quote' ? { block: added, style: item.style.name } : null;
  }

  /** A paragraph somebody added is one suggestion, with its line. */
  private put(
    item: Paragraph,
    make: (children: JsonNode[], own: BlockLook) => JsonNode,
    blockType: SuggestedBlockType | undefined
  ) {
    const own = blockLookOf(item, this.context);
    const isNew =
      this.context.suggest &&
      blockType &&
      item.mark === 'insert' &&
      item.atoms.length > 0 &&
      item.atoms.every(
        (atom) => atom.kind === 'text' && atom.change?.kind === 'insert'
      );
    if (!isNew) {
      this.runs(item, (children) => make(children, own));
      return;
    }
    const atoms = item.atoms.map((atom) => ({ ...atom, change: undefined }));
    this.runs({ ...item, atoms }, (children) => ({
      ...node('heroui-suggestion-block', children),
      suggestionId: createEntityId('suggestion'),
      change: 'insert',
      blockType,
    }));
  }

  private assembly({ at, mark, atoms }: Paragraph) {
    const isGone =
      mark === 'delete' &&
      atoms.every(
        (atom) => atom.kind === 'text' && atom.change?.kind === 'delete'
      );
    return {
      context: this.context,
      at,
      scope: isGone ? ('block' as const) : ('text' as const),
    };
  }

  private runs(item: Paragraph, make: (children: JsonNode[]) => JsonNode) {
    const runs = toRuns(trimEnd(item.atoms), this.assembly(item));
    const isMixed =
      runs.some((run) => 'inline' in run) &&
      runs.some((run) => 'block' in run && run.block.type === 'image');
    if (isMixed)
      this.context.report.note('image changed', { inText: true }, item.at);
    this.list.runs(runs, make);
  }

  add(block: JsonNode) {
    this.list.add(block);
  }
}
