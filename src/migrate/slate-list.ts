import type { BlockList } from './block-list.ts';
import type { Run } from './inline.ts';
import type { ListEntry } from './list.ts';
import { lineBreak, paragraph } from './nodes.ts';
import { readSlateLine } from './slate-inline.ts';
import {
  isInlineNode,
  isSlateText,
  lookNames,
  type SlateElement,
  type SlateNode,
  setting,
  slateKind,
  slateLook,
  slateSettings,
} from './slate-nodes.ts';
import type { JsonNode, MigrationContext } from './types.ts';

type ListKind = ListEntry['kind'];

const listNames = ['listStyleType', 'listStart', 'listRestart', 'checked'];

/** The kind of an item that has no list around it. */
export const looseKind = (node: SlateElement): ListKind =>
  'checked' in node || /check|todo|task|action/i.test(node.type ?? '')
    ? 'check'
    : 'bullet';

/** Lists of every shape: nested ones, and the indented paragraphs of Plate. */
export class SlateLists {
  constructor(
    private out: BlockList,
    private context: MigrationContext,
    private readBlocks: (nodes: readonly SlateNode[], at: string) => JsonNode[]
  ) {}

  private line(nodes: readonly SlateNode[], at: string): Run[] {
    return readSlateLine(nodes, at, this.context);
  }

  private rest(node: SlateElement, used: string[], at: string) {
    const rest = slateSettings(node, used);
    if (Object.keys(rest).length)
      this.context.report.add('block-format removed', rest, at);
  }

  /** Plate saves a list as paragraphs with an indent and a marker. */
  indented(node: SlateElement, at: string, before?: SlateNode) {
    const style = String(node.listStyleType);
    const isBullet = /^(?:disc|circle|square|bulleted)$/.test(style);
    const isCheck = style === 'todo';
    const kind = isCheck ? 'check' : isBullet ? 'bullet' : 'number';
    const usual = isBullet || isCheck || style === 'decimal';
    const used = [...lookNames, ...listNames, 'level', 'depth'];
    this.rest(node, usual ? used.filter((n) => n !== 'listRestart') : used, at);
    if (!usual)
      this.context.report.add(
        'block-format removed',
        { listStyleType: style },
        at
      );
    if (slateKind(node) !== 'paragraph')
      this.context.report.add('block-format removed', { type: node.type }, at);
    const continues =
      before && !isSlateText(before) && Boolean(before.listStyleType);
    const start = Number(node.listRestart ?? node.listStart) || 1;
    const level = Math.max(0, (Number(node.indent) || 1) - 1);
    const entry: ListEntry = {
      kind,
      level: Math.min(20, level),
      checked: node.checked === true,
      start:
        kind === 'number' && (!continues || node.listRestart)
          ? start
          : undefined,
      align: slateLook(node).align,
      children: [],
    };
    if (!continues) this.out.endList();
    this.fill(entry, this.line(node.children, at));
  }

  private fill(entry: ListEntry, runs: Run[]) {
    this.out.item(entry);
    for (const run of runs) {
      if ('block' in run) this.out.add(run.block);
      else if (this.out.lastItem === entry) entry.children.push(...run.inline);
      else this.out.add(paragraph(run.inline));
    }
  }

  list(node: SlateElement, kind: ListKind, level: number, at: string) {
    this.rest(node, ['start', 'align', 'listStyleType', 'level'], at);
    let start = kind === 'number' ? Number(node.start) || 1 : undefined;
    node.children.forEach((child, index) => {
      const place = `${at}.children[${index}]`;
      if (isSlateText(child)) {
        if (!child.text.trim()) return;
        this.fill({ kind, level, start, children: [] }, this.line([child], at));
      } else {
        const nested = slateKind(child);
        if (nested === 'bullet' || nested === 'number' || nested === 'check')
          this.list(child, nested, level + 1, place);
        else this.item(child, kind, level, place, start);
      }
      start = undefined;
    });
  }

  /** The first line is the item. Later ones go on a new line of it. */
  item(
    node: SlateElement,
    kind: ListKind,
    level: number,
    at: string,
    start?: number
  ) {
    const used = [...lookNames, 'checked', 'level', 'parent', 'number'];
    this.rest(node, used, at);
    const checked = setting(node, 'checked');
    const entry: ListEntry = {
      kind: checked === undefined ? kind : 'check',
      level,
      checked: checked === true,
      start,
      align: slateLook(node).align,
      children: [],
    };
    this.out.item(entry);
    const lines = this.itemLines(node, at);
    for (const { nodes, at: place } of lines) {
      const child = nodes[0];
      const nested = isSlateText(child) ? 'line' : slateKind(child);
      if (nested === 'bullet' || nested === 'number' || nested === 'check')
        this.list(child as SlateElement, nested, level + 1, place);
      else if (
        nested === 'line' ||
        nested === 'paragraph' ||
        nested === 'link'
      ) {
        if (!entry.children.length)
          entry.align ||= slateLook(child as SlateElement).align;
        this.addLine(
          entry,
          isInlineNode(child) ? nodes : (child as SlateElement).children,
          place
        );
      } else {
        this.context.report.add(
          'block-format changed',
          (child as SlateElement).type,
          place
        );
        this.out.add(...this.readBlocks(nodes, place));
      }
    }
  }

  private addLine(entry: ListEntry, nodes: readonly SlateNode[], at: string) {
    if (this.out.lastItem !== entry)
      this.context.report.add('block-format changed', 'paragraph', at);
    for (const run of this.line(nodes, at)) {
      if ('block' in run) this.out.add(run.block);
      else if (this.out.lastItem !== entry) this.out.add(paragraph(run.inline));
      else {
        if (entry.children.length) entry.children.push(lineBreak());
        entry.children.push(...run.inline);
      }
    }
  }

  /** Neighboring inline nodes are one line, every block is its own. */
  private itemLines({ children }: SlateElement, at: string) {
    const lines: { nodes: SlateNode[]; at: string }[] = [];
    let open = false;
    children.forEach((child, index) => {
      const inline = isInlineNode(child);
      if (inline && open) lines.at(-1)?.nodes.push(child);
      else
        lines.push({
          nodes: [child],
          at: inline ? at : `${at}.children[${index}]`,
        });
      open = inline;
    });
    return lines;
  }
}
