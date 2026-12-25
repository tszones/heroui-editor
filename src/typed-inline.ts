import { LINK, type Transformer } from '@lexical/markdown';
import type { TextNode } from 'lexical';

const pairs: Record<string, string> = {
  '＊': '*',
  '＿': '_',
  '～': '~',
  '〜': '~',
  '＝': '=',
  '｀': '`',
  '·': '`',
};
const sign = (char: string) => pairs[char] ?? char;

/** Keep the label, destination and title byte-for-byte. Brackets followed by
 * explanatory prose are common, so require a recognizable link destination. */
function $link(node: TextNode, source: string, start: number, end: number) {
  const text = source.slice(start, end);
  const found =
    /([\[［【])([^\[\]［］【】\n]+)([\]］】])([（(])((?:https?:\/\/|mailto:|\/|#|\.\.?\/).+)[)）]$/i.exec(
      text
    );
  if (!found || !/[［【］】（）]/.test(found[0])) return false;
  const index = start + found.index;
  if (index && '!！\\'.includes(source[index - 1])) return false;
  const canonical = `[${found[2]}](${found[5]})`;
  const match = LINK.regExp.exec(canonical);
  if (!match || match.index !== 0 || !LINK.replace) return false;
  const target = node.splitText(index, end)[index ? 1 : 0];
  target.selectNext(0, 0);
  LINK.replace(target, match);
  return true;
}

/** Match only closing punctuation. The registered rule decides which formats
 * this editor offers. Leave the characters between delimiters untouched. */
export function $closeInline(
  node: TextNode,
  value: string,
  start: number,
  end: number,
  rules: readonly Transformer[]
) {
  const last = value[end - 1];
  if (last === ')' || last === '）')
    return rules.includes(LINK) && $link(node, value, start, end);
  const mark = sign(last);
  let close = end - 1;
  while (close > start && sign(value[close - 1]) === mark) close--;
  const width = end - close;
  if (width > 3 || close <= start || /\s/.test(value[close - 1])) return false;
  const tag = mark.repeat(width);
  const rule = rules.find((r) => r.type === 'text-format' && r.tag === tag);
  if (rule?.type !== 'text-format') return false;
  let left = close - 1;
  while (left >= start && sign(value[left]) !== mark) left--;
  const open = left - width + 1;
  if (
    open < start ||
    sign(value[open - 1]) === mark ||
    value[open - 1] === '\\' ||
    /\s/.test(value[left + 1])
  )
    return false;
  const opening = value.slice(open, left + 1);
  if (![...opening].every((char) => sign(char) === mark)) return false;
  const closing = value.slice(close, end);
  if (opening === tag && closing === tag) return false;
  if (rule.intraword === false && open && !/[\s\p{P}]/u.test(value[open - 1]))
    return false;
  const body = value.slice(left + 1, close);
  if (!body) return false;
  if (opening === '·' || closing === '·') {
    // Chinese personal names use middle dots. Only an isolated code-like
    // token may use this ambiguous key as a one-character delimiter.
    if (
      opening !== closing ||
      (open && !/\s/.test(value[open - 1])) ||
      !/[(){}=;<>]/.test(body) ||
      !/^[\x21-\x7e]+$/.test(body)
    )
      return false;
  }
  if (mark !== '`' && (value.slice(0, open).match(/[`｀]/g)?.length ?? 0) % 2)
    return false;
  const selected = node.splitText(open, end)[open ? 1 : 0];
  selected.setTextContent(body);
  selected.selectEnd();
  for (const format of rule.format)
    if (!selected.hasFormat(format)) selected.toggleFormat(format);
  return true;
}
