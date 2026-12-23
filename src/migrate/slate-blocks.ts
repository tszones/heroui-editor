import { BlockList } from './block-list.ts';
import { section } from './frames.ts';
import type { Run } from './inline.ts';
import {
  codeBlock,
  divider,
  equation,
  heading,
  lineBreak,
  paragraph,
} from './nodes.ts';
import {
  convertedSlate,
  hiddenNodes,
  isEmptySlate,
  isToggle,
  readSlateFrame,
} from './slate-frames.ts';
import { readSlateLine, slateText } from './slate-inline.ts';
import { looseKind, SlateLists } from './slate-list.ts';
import { readSlateMedia } from './slate-media.ts';
import {
  headingLevel,
  isInlineNode,
  lookNames,
  type SlateElement,
  type SlateNode,
  setting,
  slateKind,
  slateLook,
  slateSettings,
} from './slate-nodes.ts';
import { readSlateTable } from './slate-table.ts';
import { blockLook, type JsonNode, type MigrationContext } from './types.ts';

/** Reads one level of a document. Nested levels use a new reader. */
export class SlateReader {
  private out = new BlockList();
  private lists: SlateLists;

  constructor(
    private context: MigrationContext,
    private align?: unknown
  ) {
    this.lists = new SlateLists(this.out, context, (nodes, at) =>
      new SlateReader(context).read(nodes, at)
    );
  }

  /** `first` is the place of the first node when earlier ones are left out. */
  read(nodes: readonly SlateNode[], at = '', first = 0): JsonNode[] {
    const path = at ? at + '.children' : '';
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const place = `${path}[${first + i}]`;
      if (!isInlineNode(node)) {
        const element = node as SlateElement;
        if (isToggle(element) && !convertedSlate(element, this.context)) {
          const inside = hiddenNodes(nodes, i);
          this.toggle(element, inside, place, at, first + i + 1);
          i += inside.length;
        } else this.block(element, place, nodes[i - 1]);
        continue;
      }
      // Text without a paragraph, as in a table cell or a quote.
      const from = i;
      while (i + 1 < nodes.length && isInlineNode(nodes[i + 1])) i++;
      this.out.runs(this.line(nodes.slice(from, i + 1), at), (children) =>
        paragraph(children, blockLook(this.align))
      );
    }
    this.out.endList();
    return this.out.blocks;
  }

  private toggle(
    node: SlateElement,
    inside: readonly SlateNode[],
    place: string,
    at: string,
    first: number
  ) {
    const look = { ...this.look(node), indent: 0 };
    const title = new SlateReader(this.context);
    title.mixed(node, place, (children) => paragraph(children, look));
    title.out.endList();
    const body = new SlateReader(this.context).read(inside, at, first);
    const rest = slateSettings(node, lookNames);
    const { blocks } = title.out;
    this.out.endList();
    this.out.add(
      section(String(node.type), rest, blocks, body, place, this.context)
    );
  }

  private line(nodes: readonly SlateNode[], at: string): Run[] {
    return readSlateLine(nodes, at, this.context);
  }

  private look(node: SlateElement) {
    return slateLook(node, this.align);
  }

  private rest(node: SlateElement, used: string[], at: string) {
    const rest = slateSettings(node, used);
    if (Object.keys(rest).length)
      this.context.report.add('block-format removed', rest, at);
  }

  private block(node: SlateElement, at: string, before?: SlateNode) {
    const kind = slateKind(node);
    const isList = /^(?:bullet|number|check)$/.test(kind);
    if (node.listStyleType && node.type && !isList) {
      this.lists.indented(node, at, before);
      return;
    }
    if (kind !== 'item') this.out.endList();
    if (kind === 'paragraph' || kind === 'heading' || kind === 'line') {
      this.rest(node, [...lookNames, 'level', 'depth'], at);
      this.mixed(node, at, (children) =>
        kind === 'heading'
          ? heading(headingLevel(node), children, this.look(node))
          : paragraph(children, this.look(node))
      );
    } else if (kind === 'quote') {
      this.rest(node, lookNames, at);
      this.out.quote(
        new SlateReader(this.context, this.look(node).align).read(
          node.children,
          at
        ),
        (block) =>
          this.context.report.add('block-format changed', block.type, at)
      );
    } else if (kind === 'bullet' || kind === 'number' || kind === 'check')
      this.lists.list(node, kind, 0, at);
    else if (kind === 'item') this.lists.item(node, looseKind(node), 0, at);
    else if (kind === 'code') this.code(node, at);
    else if (kind === 'divider') this.out.add(divider());
    else if (kind === 'math') {
      const latex = setting(node, 'texExpression', 'latex', 'formula');
      const source = String(latex ?? slateText(node));
      if (source.trim()) this.out.add(equation(source, false));
    } else if (kind === 'table')
      this.out.add(
        ...readSlateTable(node, at, this.context, (cell, cellAt) =>
          new SlateReader(
            this.context,
            setting(cell, 'align', 'textAlign')
          ).read(cell.children, cellAt)
        )
      );
    else this.other(node, at);
  }

  /** A line of text. A list or an image in it follows as a block. */
  private mixed(
    node: SlateElement,
    at: string,
    make: (children: JsonNode[]) => JsonNode
  ) {
    const isLine = node.children.every(
      (child) =>
        isInlineNode(child) ||
        /^(?:image|math|custom)$/.test(slateKind(child as SlateElement))
    );
    if (isLine) this.out.runs(this.line(node.children, at), make);
    else this.out.add(...new SlateReader(this.context).read(node.children, at));
  }

  private code(node: SlateElement, at: string) {
    const names = ['lang', 'language', 'content'];
    this.rest(node, names, at);
    const lines = node.children.some((child) => 'children' in child);
    const written = node.children.map(slateText).join(lines ? '\n' : '');
    const language = setting(node, 'lang', 'language');
    this.out.add(
      codeBlock(written || String(node.content ?? ''), String(language ?? ''))
    );
  }

  /** A node the editor does not know: its content stays, its frame does not. */
  private other(node: SlateElement, at: string) {
    const media = readSlateMedia(node, at, this.context);
    if (media) {
      this.out.add(...media);
      return;
    }
    const { report } = this.context;
    const name = String(node.type);
    const value = slateSettings(node);
    // A drawing that is written as code, such as Mermaid.
    const code = setting(node, 'code', 'source');
    const isEmpty = isEmptySlate(node);
    const found =
      convertedSlate(node, this.context) ??
      readSlateFrame(node, at, this.context, (nodes, place, first) =>
        new SlateReader(this.context, this.look(node).align).read(
          nodes,
          place,
          first
        )
      );
    if (found) {
      this.out.add(...found);
    } else if (isEmpty && typeof code === 'string') {
      report.add('block-format removed', { type: name, ...value }, at);
      const drawing = setting(node, 'language', 'drawingType') ?? name;
      this.out.add(codeBlock(code, String(drawing)));
    } else if (isEmpty) report.add('embed removed', { [name]: value }, at);
    else {
      report.add('block-format removed', { type: name, ...value }, at);
      this.out.add(
        ...new SlateReader(this.context, this.look(node).align).read(
          node.children,
          at
        )
      );
    }
  }
}
