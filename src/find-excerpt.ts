import { $isHeadingNode } from '@lexical/rich-text';
import { $getNodeByKey, $getRoot, type LexicalNode } from 'lexical';
import type { TextMatch } from './find-text.ts';

/** One match in a list of results. */
export interface FindResult {
  /** Position among all matches, for `goTo`. */
  index: number;
  before: string;
  match: string;
  after: string;
  /** Heading the match is under, or an empty string. */
  section: string;
}

/** Text kept in front of the match, so it stays visible in a narrow list. */
const LEAD = 24;
const TAIL = 80;

/** Never between the two halves of an emoji. */
const wholeAt = (text: string, index: number) =>
  /[\uDC00-\uDFFF]/.test(text[index] ?? '') ? index - 1 : index;

function $lineOf(node: LexicalNode): LexicalNode {
  let line = node;
  let parent = node.getParent();
  while (parent && line.isInline()) {
    line = parent;
    parent = line.getParent();
  }
  return line;
}

function $excerpt(match: TextMatch) {
  const [first] = match.parts;
  const node = $getNodeByKey(first.key);
  if (!node) return null;
  let start = first.from;
  let current: LexicalNode | null = node;
  const line = $lineOf(node);
  while (current && !current.is(line)) {
    for (const sibling of current.getPreviousSiblings())
      start += sibling.getTextContentSize();
    current = current.getParent();
  }
  const text = line.getTextContent();
  const end =
    start + match.parts.reduce((size, { from, to }) => size + to - from, 0);
  const cut = start > LEAD ? text.lastIndexOf(' ', start - LEAD / 2) + 1 : 0;
  const from = wholeAt(text, Math.max(cut, start - LEAD));
  return {
    before: (from > 0 ? '…' : '') + text.slice(from, start),
    match: text.slice(start, end),
    after: text.slice(end, wholeAt(text, end + TAIL)),
  };
}

/** Matches with the words around them. Must run inside a read. */
export function $findResults(
  matches: readonly TextMatch[],
  limit: number
): FindResult[] {
  const sections = new Map<string, string>();
  let section = '';
  for (const block of $getRoot().getChildren()) {
    if ($isHeadingNode(block)) section = block.getTextContent().trim();
    sections.set(block.getKey(), section);
  }
  return matches.slice(0, limit).flatMap((match, index) => {
    const excerpt = $excerpt(match);
    if (!excerpt) return [];
    const block = $getNodeByKey(match.parts[0].key)?.getTopLevelElement();
    return {
      ...excerpt,
      index,
      section: sections.get(block?.getKey() ?? '') ?? '',
    };
  });
}
