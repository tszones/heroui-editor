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
  }
  return { definitions, kept };
}

/**
 * Writes `[text][label]` and its `[label]: address` line as an inline link.
 * The document has no node for the address line, and left as text it would be
 * escaped on export, which breaks every link that uses it. Footnotes, whose
 * label starts with `^`, are left alone.
 */
export function inlineReferences(source: string): string {
  if (!/^ {0,3}\[[^\]]+\]:/m.test(source)) return source;
  const { definitions, kept } = takeDefinitions(source);
  if (definitions.size === 0) return source;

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
  let run: string[] = [];
  const flush = () => {
    if (run.length > 0) output.push(inline(run.join('\n')));
    run = [];
  };
  for (const [index, line] of kept.entries()) {
    // Inline code ends with its paragraph.
    if (!code[index] && line.trim()) {
      run.push(line);
      continue;
    }
    flush();
    output.push(line);
  }
  flush();
  return output.join('\n');
}
