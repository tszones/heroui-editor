/**
 * Writes a saved document as short text, one line per block, so a pasted
 * sample can be compared with the expected result by reading it.
 */
interface SavedNode {
  type: string;
  children?: SavedNode[];
  text?: string;
  format?: number | string;
  style?: string;
  indent?: number;
  tag?: string;
  url?: string;
  listType?: string;
  $?: { numbering?: string; continued?: boolean };
  value?: number;
  checked?: boolean;
  language?: string | null;
  src?: string;
  altText?: string;
  colSpan?: number;
  rowSpan?: number;
  headerState?: number;
  backgroundColor?: string | null;
  colWidths?: number[];
}

const formats = [
  [1, 'b'],
  [2, 'i'],
  [4, 's'],
  [8, 'u'],
  [16, 'code'],
  [32, 'sub'],
  [64, 'sup'],
  [128, 'mark'],
] as const;

const inlineTypes = new Set(['text', 'link', 'autolink', 'linebreak', 'tab']);
const isInline = (node: SavedNode) =>
  inlineTypes.has(node.type) || node.type === 'code-highlight';

function textRun(node: SavedNode): string {
  const bits = typeof node.format === 'number' ? node.format : 0;
  const names: string[] = formats
    .filter(([bit]) => bits & bit)
    .map(([, name]) => name);
  if (node.style) names.push(`style ${node.style}`);
  const text = (node.text ?? '').replaceAll('\u00a0', '␣');
  return names.length ? `{${names.join(' ')}|${text}}` : text;
}

function inline(nodes: SavedNode[]): string {
  // Adjacent runs with one style read as one run, whatever the source split.
  const merged: SavedNode[] = [];
  for (const node of nodes) {
    const last = merged.at(-1);
    if (
      node.type === 'text' &&
      last?.type === 'text' &&
      last.format === node.format &&
      last.style === node.style
    )
      last.text = `${last.text}${node.text}`;
    else merged.push({ ...node });
  }
  return merged
    .map((node) => {
      if (node.type === 'linebreak') return '⏎';
      if (node.type === 'tab') return '⇥';
      if (node.url !== undefined)
        return `[${inline(node.children ?? [])}](${node.url})`;
      if (node.type === 'text') return textRun(node);
      return `<${node.type}>`;
    })
    .join('');
}

function attributes(node: SavedNode): string {
  const parts: string[] = [];
  if (typeof node.format === 'string' && node.format)
    parts.push(`align ${node.format}`);
  if (node.indent && node.type !== 'listitem')
    parts.push(`indent ${node.indent}`);
  return parts.length ? ` {${parts.join(', ')}}` : '';
}

const rawText = (node: SavedNode): string =>
  node.type === 'linebreak'
    ? '\n'
    : node.type === 'tab'
      ? '\t'
      : (node.text ?? (node.children ?? []).map(rawText).join(''));

function listLines(list: SavedNode): string[] {
  const kind = list.listType ?? 'bullet';
  const lines: string[] = [];
  for (const item of list.children ?? []) {
    const children = item.children ?? [];
    const text = children.filter(isInline);
    const blocks = children.filter((child) => !isInline(child));
    if (text.length || !blocks.length) {
      const marker =
        kind === 'number'
          ? `${item.value}${list.$?.numbering ?? ''}${list.$?.continued ? '+' : ''}.`
          : kind === 'check'
            ? item.checked
              ? '[x]'
              : '[ ]'
            : '-';
      lines.push(`${marker} ${inline(text)}${attributes(item)}`);
    }
    for (const block of blocks)
      lines.push(...blockLines(block).map((line) => `   ${line}`));
  }
  return lines;
}

function cellText(cell: SavedNode): string {
  const notes: string[] = [];
  if (cell.headerState) notes.push('th');
  if ((cell.colSpan ?? 1) > 1) notes.push(`cols ${cell.colSpan}`);
  if ((cell.rowSpan ?? 1) > 1) notes.push(`rows ${cell.rowSpan}`);
  if (cell.backgroundColor) notes.push(`background ${cell.backgroundColor}`);
  const body = (cell.children ?? [])
    .flatMap((child) =>
      child.type === 'paragraph'
        ? [`${inline(child.children ?? [])}${attributes(child)}`]
        : blockLines(child)
    )
    .join(' ¶ ');
  return `${notes.length ? `{${notes.join(', ')}} ` : ''}${body}`;
}

function blockLines(node: SavedNode): string[] {
  const children = node.children ?? [];
  switch (node.type) {
    case 'heading':
      return [`${node.tag}: ${inline(children)}${attributes(node)}`];
    case 'paragraph':
      return [`p: ${inline(children)}${attributes(node)}`];
    case 'list':
      return listLines(node);
    case 'code':
      return [
        `code ${node.language ?? '-'}`,
        ...children
          .map(rawText)
          .join('')
          .split('\n')
          .map((line) => `  > ${line}`),
      ];
    case 'image':
      return [`image: ${node.altText} <${node.src?.slice(0, 80)}>`];
    case 'horizontalrule':
      return ['hr'];
    case 'table':
      return [
        `table${node.colWidths ? ` {widths ${node.colWidths.map(Math.round).join(' ')}}` : ''}`,
        ...children.map(
          (row) => `  | ${(row.children ?? []).map(cellText).join(' | ')} |`
        ),
      ];
    default: {
      if (isInline(node)) return [`${node.type}: ${inline([node])}`];
      if (children.every(isInline))
        return [`${node.type}: ${inline(children)}${attributes(node)}`];
      return [
        node.type,
        ...children.flatMap(blockLines).map((line) => `  ${line}`),
      ];
    }
  }
}

export function outline(state: { root: object }): string {
  return ((state.root as SavedNode).children ?? [])
    .flatMap(blockLines)
    .join('\n');
}
