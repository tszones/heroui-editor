interface Definition {
  url: string;
  title: string;
}

const definition =
  /^ {0,3}\[((?!\^)(?:[^[\]\\]|\\.)+)\]:[ \t]*(<[^<>]*>|[^\s<]\S*)(?:[ \t]+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()\\]|\\.)*\)))?[ \t]*$/;
const fence = /^\s*(?:[-+*>]\s+)*(`{3,}|~{3,})/;
/** Escapes and inline code first, so brackets inside them stay as they are. */
const reference =
  /\\.|(?<!`)(`+)(?!`)[\s\S]*?[^`]\1(?!`)|(!?)\[((?:[^[\]\\]|\\.)+)\](?:\[((?:[^[\]\\]|\\.)*)\])?(?![([:])/g;

const labelKey = (label: string) =>
  label.trim().replace(/\s+/g, ' ').toLowerCase();

/** Marks the lines of fenced code, including the fences. */
function codeLines(lines: string[]): boolean[] {
  let open = '';
  return lines.map((line) => {
    const mark = fence.exec(line)?.[1];
    if (!open) {
      open = mark ?? '';
      return Boolean(mark);
    }
    if (mark?.startsWith(open) && line.trim() === mark) open = '';
    return true;
  });
}

/** Takes the address lines out. One cannot interrupt a paragraph. */
function takeDefinitions(source: string) {
  const from: number[] = [];
  const lines = source.split('\n');
  const code = codeLines(lines);
  const definitions = new Map<string, Definition>();
  const kept: string[] = [];
  let mayDefine = true;
  for (const [index, line] of lines.entries()) {
    const match = !code[index] && mayDefine ? definition.exec(line) : null;
    if (match) {
      const [, label, url, title = ''] = match;
      const key = labelKey(label);
      if (!definitions.has(key))
        definitions.set(key, {
          url: url.replace(/^<|>$/g, '').replaceAll(' ', '%20'),
          title: title.slice(1, -1).replace(/(?<!\\)"/g, '\\"'),
        });
      continue;
    }
    mayDefine = code[index] || !line.trim() || /^ {0,3}#{1,6}\s/.test(line);
    kept.push(line);
    from.push(index);
  }
  return { definitions, kept, from };
}

/** Text without its address lines, and the line each of its lines came from. */
export interface InlinedReferences {
  text: string;
  from: number[];
}

/**
 * Writes `[text][label]` and its `[label]: address` line as an inline link.
 * The document has no node for the address line, and left as text it would be
 * escaped on export, which breaks every link that uses it. Footnotes, whose
 * label starts with `^`, are left alone. Returns null when there are none.
 */
export function readReferences(source: string): InlinedReferences | null {
  if (!/^ {0,3}\[[^\]]+\]:/m.test(source)) return null;
  const { definitions, kept, from } = takeDefinitions(source);
  if (definitions.size === 0) return null;

  const inline = (text: string) =>
    text.replace(reference, (whole, _ticks, image, words, label) => {
      if (words === undefined) return whole;
      const target = definitions.get(labelKey(label || words));
      if (!target) return whole;
      const title = target.title && ` "${target.title}"`;
      return `${image}[${words}](${target.url}${title})`;
    });
  const code = codeLines(kept);
  const output: string[] = [];
  const origin: number[] = [];
  let run: string[] = [];
  const flush = (end: number) => {
    if (run.length === 0) return;
    const lines = inline(run.join('\n')).split('\n');
    // A label that went over two lines leaves one line less.
    const last = run.length - 1;
    for (const [index, line] of lines.entries()) {
      output.push(line);
      const at = index === lines.length - 1 ? last : Math.min(index, last);
      origin.push(from[end - run.length + at]);
    }
    run = [];
  };
  for (const [index, line] of kept.entries()) {
    // Inline code ends with its paragraph.
    if (!code[index] && line.trim()) {
      run.push(line);
      continue;
    }
    flush(index);
    output.push(line);
    origin.push(from[index]);
  }
  flush(kept.length);
  return { text: output.join('\n'), from: origin };
}

/** The same text for a reader that does not need the lines. */
export const inlineReferences = (source: string): string =>
  readReferences(source)?.text ?? source;
