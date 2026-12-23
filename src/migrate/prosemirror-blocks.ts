import { BlockList } from './block-list.ts';
import { isInline, type Piece, type Run, readRuns } from './inline.ts';
import type { ListEntry } from './list.ts';
import { customEmbed } from './media.ts';
import {
  codeBlock,
  divider,
  equation,
  heading,
  lineBreak,
  paragraph,
  text,
} from './nodes.ts';
import { readProseMirrorFrame } from './prosemirror-frames.ts';
import {
  attributesOf,
  latexOf,
  type ProseMirrorNode,
  readInline,
  readMedia,
  reportAttributes,
  typeName,
} from './prosemirror-inline.ts';
import { readTable } from './prosemirror-table.ts';
import { blockLook, type JsonNode, type MigrationContext } from './types.ts';

const listKinds: Record<string, ListEntry['kind']> = {
  bulletList: 'bullet',
  orderedList: 'number',
  taskList: 'check',
  todoList: 'check',
};
const lookKeys = ['textAlign', 'align', 'indent', 'dir', 'level'];

const isTextNode = (node: ProseMirrorNode) =>
  /^(?:text|hardBreak|mention|emoji|hashtag|mathInline|inlineMath)$/.test(
    typeName(node)
  );

/** Reads one level of a document. Nested levels use a new reader. */
export class ProseMirrorReader {
  private out = new BlockList();

  constructor(
    private context: MigrationContext,
    private align?: unknown
  ) {}

  /** `first` is the place of the first node when earlier ones are left out. */
  read(nodes: readonly ProseMirrorNode[] = [], at = '', first = 0): JsonNode[] {
    const place = (index: number) =>
      (at ? at + '.' : '') + `content[${first + index}]`;
    for (let i = 0; i < nodes.length; i++) {
      if (isTextNode(nodes[i])) {
        // Text without a paragraph, as in a table cell of an older schema.
        const from = i;
        while (i + 1 < nodes.length && isTextNode(nodes[i + 1])) i++;
        const pieces = nodes
          .slice(from, i + 1)
          .map((node, k) => readInline(node, place(from + k), this.context));
        this.out.runs(readRuns(pieces, this.context), (children) =>
          paragraph(children, blockLook(this.align))
        );
      } else this.block(nodes[i], place(i));
    }
    this.out.endList();
    return this.out.blocks;
  }

  private block(node: ProseMirrorNode, at: string) {
    const name = typeName(node);
    const attrs = attributesOf(node);
    if (listKinds[name]) {
      this.list(node, at, 0);
      this.out.endList();
    } else if (/(?:task|todo|^list)Item$/i.test(name)) {
      this.item(node, at, name === 'listItem' ? 'bullet' : 'check', 0);
    } else if (name === 'heading' || name === 'paragraph') {
      reportAttributes(
        node,
        lookKeys,
        'block-format removed',
        at,
        this.context
      );
      const look = this.look(node);
      this.out.runs(this.line(node, at), (children) =>
        name === 'heading'
          ? heading(Number(attrs.level) || 1, children, look)
          : paragraph(children, look)
      );
    } else if (name === 'blockquote') this.quote(node, at);
    else if (name === 'codeBlock') this.code(node, at);
    else if (name === 'horizontalRule') this.out.add(divider());
    else if (name === 'table')
      this.out.add(
        readTable(node, at, this.context, (cell, cellAt) => {
          const { align, textAlign } = attributesOf(cell);
          return new ProseMirrorReader(this.context, textAlign ?? align).read(
            cell.content,
            cellAt
          );
        })
      );
    else if (/^(?:mathBlock|blockMath|math|mathematics)$/.test(name)) {
      const latex = latexOf(node);
      if (latex.trim()) this.out.add(equation(latex, false));
    } else this.other(node, at);
  }

  private look(node: ProseMirrorNode) {
    const { textAlign, align, indent, dir } = attributesOf(node);
    return blockLook(textAlign ?? align ?? this.align, indent, dir);
  }

  private line(node: ProseMirrorNode, at: string): Run[] {
    const pieces = (node.content ?? []).map(
      (child, index): Piece =>
        readInline(child, `${at}.content[${index}]`, this.context)
    );
    return readRuns(pieces, this.context);
  }

  private list(node: ProseMirrorNode, at: string, level: number) {
    const kind = listKinds[typeName(node)] ?? 'bullet';
    const { start, order } = attributesOf(node);
    reportAttributes(
      node,
      ['start', 'order', 'tight', 'type'],
      'block-format removed',
      at,
      this.context
    );
    node.content?.forEach((item, index) => {
      const first = kind === 'number' && index === 0;
      this.item(
        item,
        `${at}.content[${index}]`,
        kind,
        level,
        first ? Math.trunc(Number(start ?? order ?? 1)) || 1 : undefined
      );
    });
  }

  /** The first paragraph is the item. Later ones go on a new line of it. */
  private item(
    node: ProseMirrorNode,
    at: string,
    kind: ListEntry['kind'],
    level: number,
    start?: number
  ) {
    const checked = attributesOf(node).checked === true;
    const known = ['checked', 'value', 'spread', 'closed', 'nested'];
    reportAttributes(node, known, 'block-format removed', at, this.context);
    const entry: ListEntry = { kind, level, checked, start, children: [] };
    this.out.item(entry);
    let filled = false;
    node.content?.forEach((child, index) => {
      const place = `${at}.content[${index}]`;
      const name = typeName(child);
      if (listKinds[name]) {
        this.list(child, place, level + 1);
        return;
      }
      if (name !== 'paragraph' || this.out.lastItem !== entry) {
        this.context.report.add('block-format changed', child.type, place);
        this.block(child, place);
        return;
      }
      if (!filled) entry.align = this.look(child).align;
      for (const run of this.line(child, place)) {
        if ('block' in run) this.out.add(run.block);
        else if (this.out.lastItem !== entry)
          this.out.add(paragraph(run.inline));
        else {
          if (filled) entry.children.push(lineBreak());
          entry.children.push(...run.inline);
          filled = true;
        }
      }
    });
  }

  private quote(node: ProseMirrorNode, at: string) {
    const blocks = new ProseMirrorReader(this.context).read(node.content, at);
    this.out.quote(blocks, (block) =>
      this.context.report.add('block-format changed', block.type, at)
    );
  }

  private code(node: ProseMirrorNode, at: string) {
    const { language, params, lang } = attributesOf(node);
    const known = ['language', 'params', 'lang'];
    reportAttributes(node, known, 'block-format removed', at, this.context);
    const name = language ?? lang ?? params;
    const source = (node.content ?? [])
      .map((child) => (typeName(child) === 'hardBreak' ? '\n' : child.text))
      .join('');
    this.out.add(codeBlock(source, typeof name === 'string' ? name : null));
  }

  /** A node the editor does not know: its content stays, its frame does not. */
  private other(node: ProseMirrorNode, at: string) {
    const media = readMedia(node, at, this.context);
    if (media !== undefined) {
      if (media) this.out.add(media);
      return;
    }
    const { content } = node;
    const attrs = attributesOf(node);
    const value = content?.length ? { attrs, content } : attrs;
    const found = content?.length
      ? this.context.options.convertEmbed?.(node.type, value)
      : customEmbed(node.type, value, at, this.context);
    if (!found) {
      this.out.add(
        ...readProseMirrorFrame(node, at, this.context, (nodes, place, from) =>
          new ProseMirrorReader(this.context, this.align).read(
            nodes,
            place,
            from
          )
        )
      );
      return;
    }
    const nodes =
      typeof found === 'string' ? text(found) : ([found].flat() as JsonNode[]);
    if (nodes.length && nodes.every(isInline)) this.out.add(paragraph(nodes));
    else this.out.add(...nodes);
  }
}
