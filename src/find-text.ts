import {
  $createRangeSelection,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $isTabNode,
  $isTextNode,
  $setSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  SKIP_DOM_SELECTION_TAG,
  type TextNode,
} from 'lexical';
import { $innerNodes } from './selection-text.ts';

export interface SearchQuery {
  text: string;
  matchCase: boolean;
  wholeWord?: boolean;
}

interface Span {
  key: NodeKey;
  from: number;
  to: number;
}

export interface TextMatch {
  start: number;
  parts: Span[];
}

// Map the offsets in one line of text back to its formatted Lexical leaves.
// The scan is monotone even when the same leaf contains a lot of matches.
function matchLine(
  line: string,
  spans: Span[],
  pattern: RegExp,
  offset: number
) {
  const matches: TextMatch[] = [];
  let index = 0;
  for (const hit of line.matchAll(pattern)) {
    const start = hit.index;
    const end = start + hit[0].length;
    const parts: Span[] = [];
    while (spans[index].to <= start) index++;
    for (let i = index; i < spans.length && spans[i].from < end; i++) {
      const span = spans[i];
      parts.push({
        key: span.key,
        from: Math.max(span.from, start) - span.from,
        to: Math.min(span.to, end) - span.from,
      });
    }
    matches.push({ start: offset + start, parts });
  }
  return matches;
}

const CJK =
  '[\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}\\p{sc=Hangul}\\p{sc=Thai}]';
/** Languages without spaces have no word edges to look for. */
const WORD = `(?!${CJK})[\\p{L}\\p{M}\\p{N}_]`;

function searchPattern({ text, matchCase, wholeWord }: SearchQuery) {
  let source = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (wholeWord) {
    const isWord = new RegExp(`^${WORD}`, 'u');
    if (isWord.test(text)) source = `(?<!${WORD})${source}`;
    if (isWord.test([...text].at(-1) ?? '')) source += `(?!${WORD})`;
  }
  return new RegExp(source, matchCase ? 'gu' : 'giu');
}

/** Search across inline marks and links, stopping at structural boundaries. */
export function $findText(query: SearchQuery): TextMatch[] {
  if (!query.text || /[\r\n\t]/.test(query.text)) return [];
  return $matchText(searchPattern(query));
}

/** Scan formatted runs with a global, nonempty pattern. */
export function $matchText(
  pattern: RegExp,
  include?: (node: TextNode) => boolean
) {
  const results: TextMatch[] = [];
  let offset = 0;
  let line = '';
  let spans: Span[] = [];
  const flush = () => {
    if (!line) return;
    for (const match of matchLine(line, spans, pattern, offset))
      results.push(match);
    offset += line.length + 1;
    line = '';
    spans = [];
  };
  const visit = (node: LexicalNode) => {
    if ($isElementNode(node)) {
      if (!node.isInline()) flush();
      for (const child of node.getChildren()) visit(child);
      if (!node.isInline()) flush();
    } else if (
      $isTextNode(node) &&
      !$isTabNode(node) &&
      !node.isTextEntity() &&
      !node.isToken() &&
      !node.isSegmented() &&
      (!include || include(node))
    ) {
      const from = line.length;
      line += node.getTextContent();
      spans.push({ key: node.getKey(), from, to: line.length });
    } else {
      flush();
      for (const inside of $innerNodes(node)) visit(inside);
    }
  };
  visit($getRoot());
  return results;
}

export function matchIndex(matches: TextMatch[], offset: number) {
  const index = matches.findIndex((match) => match.start >= offset);
  return index < 0 ? 0 : index;
}

// Right-to-left edits keep every earlier offset valid. Insert only once, in
// the first leaf, so links and formatting around the match survive intact.
function $replaceMatch(match: TextMatch, replacement: string) {
  for (let i = match.parts.length - 1; i >= 0; i--) {
    const { key, from, to } = match.parts[i];
    const node = $getNodeByKey(key);
    if (!$isTextNode(node)) continue;
    const insert = i === 0 ? replacement : '';
    if (!insert && from === 0 && to === node.getTextContentSize()) {
      node.remove();
    } else {
      node.spliceText(from, to - from, insert);
    }
  }
}

/** One undo step. Re-read the document inside the update before editing. */
/** Selects the words of a match in the text. */
export function $selectMatch({ parts }: TextMatch): void {
  const last = parts[parts.length - 1];
  const start = $getNodeByKey(parts[0].key);
  const end = $getNodeByKey(last.key);
  if (!$isTextNode(start) || !$isTextNode(end)) return;
  const selection = $createRangeSelection();
  selection.setTextNodeRange(start, parts[0].from, end, last.to);
  $setSelection(selection);
}

export function replaceText(
  editor: LexicalEditor,
  query: SearchQuery,
  replacement: string,
  offset: number | 'all'
) {
  if (!editor.isEditable() || /[\n\r\t]/.test(replacement)) return;
  editor.update(
    () => {
      const matches = $findText(query);
      if (!matches.length) return;
      if (offset !== 'all') {
        $replaceMatch(matches[matchIndex(matches, offset)], replacement);
        return;
      }
      for (let i = matches.length - 1; i >= 0; i--) {
        $replaceMatch(matches[i], replacement);
      }
    },
    { tag: [HISTORY_PUSH_TAG, SKIP_DOM_SELECTION_TAG] }
  );
}
