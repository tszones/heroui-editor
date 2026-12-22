import { type ListEntry, lists } from './list.ts';
import { codeBlock, heading, lineBreak, paragraph, quote } from './nodes.ts';
import {
  lineKeys,
  readParts,
  reportUnknown,
  tableKeys,
  textKeys,
} from './quill-inline.ts';
import { isBlockEmbed, type Line } from './quill-lines.ts';
import type {
  BlockAlign,
  BlockLook,
  JsonNode,
  MigrationContext,
} from './types.ts';

const alignments = new Set(['left', 'center', 'right', 'justify']);

function look(line: Line): BlockLook {
  const { align, indent, direction } = line.attributes;
  return {
    align: alignments.has(String(align)) ? (align as BlockAlign) : '',
    indent: Math.min(20, Math.max(0, Math.trunc(Number(indent)) || 0)),
    direction: direction === 'rtl' ? 'rtl' : null,
  };
}

const plainText = (line: Line, context: MigrationContext) =>
  line.parts
    .map((part) => {
      if (typeof part.value === 'string') return part.value;
      context.report.add('embed removed', part.value, part.at);
      return '';
    })
    .join('');

function listKind(value: unknown): ListEntry['kind'] {
  if (value === 'checked' || value === 'unchecked') return 'check';
  return value === 'ordered' ? 'number' : 'bullet';
}

function reportLine(line: Line, context: MigrationContext, inTable: boolean) {
  if (line.withText || isBlockEmbed(line.parts.at(-1)?.value)) return;
  reportUnknown(
    line.attributes,
    (name) =>
      lineKeys.has(name) ||
      textKeys.has(name) ||
      (inTable && tableKeys.has(name)),
    'block-format',
    line.at,
    context
  );
}

/** The parts of a line. An image leaves the line and loses its placement. */
function readRuns(line: Line, context: MigrationContext) {
  const runs = readParts(line, context);
  if (!line.parts.length) runs.push({ inline: [] });
  const { align, indent, list } = line.attributes;
  const placed = align || indent || list;
  if (
    placed &&
    runs.some((run) => 'block' in run && run.block.type === 'image')
  )
    context.report.add(
      'media-layout removed',
      { align, indent, list },
      line.at
    );
  return runs;
}

function listEntry(line: Line, children: JsonNode[]): ListEntry {
  const { indent = 0, ...rest } = look(line);
  const { list } = line.attributes;
  return {
    ...rest,
    kind: listKind(list),
    level: indent,
    checked: list === 'checked',
    children,
  };
}

function textBlock(line: Line, children: JsonNode[]): JsonNode {
  const { header, blockquote } = line.attributes;
  if (header) return heading(Number(header) || 1, children, look(line));
  return (blockquote ? quote : paragraph)(children, look(line));
}

function joinQuote(
  last: JsonNode | undefined,
  line: Line,
  before: Line | undefined,
  children: JsonNode[]
) {
  const { align, indent } = look(line);
  if (
    last?.type !== 'quote' ||
    !line.attributes.blockquote ||
    !before?.attributes.blockquote ||
    last.format !== align ||
    last.indent !== indent
  )
    return false;
  last.children?.push(lineBreak(), ...children);
  return true;
}

/** Lines outside tables, or the lines of one cell. */
export function readQuillBlocks(
  lines: Line[],
  context: MigrationContext,
  inTable = false
): JsonNode[] {
  const out: JsonNode[] = [];
  let entries: ListEntry[] = [];
  let counters: number[] = [];
  const closeList = () => {
    out.push(...lists(entries, counters));
    entries = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const { attributes } = line;
    reportLine(line, context, inTable);
    if (!attributes.list) {
      closeList();
      counters = [];
    }
    const language = attributes['code-block'];
    if (language) {
      const code = [plainText(line, context)];
      while (lines[i + 1]?.attributes['code-block'] === language)
        code.push(plainText(lines[++i], context));
      out.push(codeBlock(code.join('\n'), String(language)));
      continue;
    }
    readRuns(line, context).forEach((run, index) => {
      if ('inline' in run && attributes.list && index === 0) {
        entries.push(listEntry(line, run.inline));
        return;
      }
      closeList();
      if ('block' in run) out.push(run.block);
      // Neighboring quote lines look like one quote in Quill.
      else if (!joinQuote(out.at(-1), line, lines[i - 1], run.inline))
        out.push(textBlock(line, run.inline));
    });
  }
  closeList();
  return out;
}
