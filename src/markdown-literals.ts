import type { SerializedEditorState } from 'lexical';

/**
 * Text can look like Markdown: a paragraph starting with `- `, or a literal
 * `==`. The exporter escapes emphasis but not these, so they came back as a
 * list or a highlight. Each such character is swapped for a stand-in before
 * the export and written as an escape afterwards. The stand-ins are
 * punctuation, like the characters they replace, so the exporter still places
 * the marks around them correctly.
 */
interface JsonNode {
  type?: string;
  version?: number;
  text?: string;
  format?: unknown;
  children?: JsonNode[];
}

type StandIns = Map<string, string>;

/** Text that would start another block if it stood at the start of a line. */
const blockStart =
  /^(\s*)(?:[-+](?=\s|$|-{2,}\s*$)|[-:](?=[-:\s]*\|[-:|\s]*$)|#(?=#{0,5}(?:\s|$))|[>|]|\d+[.)](?=\s|$)|\$(?=\$)|\[!(?=(?:note|tip|important|warning|caution)\]\s*$))/i;

/** The start of a footnote, `[^1]:`. Escaped, its marks lose their note. */
const footnoteStart = /^ {0,3}\[\^[^\s[\]]+\](?=:)/;
const footnote = 'footnote]';

/** A backslash at the end of inline code, where nothing can be escaped. */
const codeBackslash = 'code\\';
const escapes: Record<string, string> = {
  '=': '&#61;',
  '\\': '&#92;',
  [codeBackslash]: '\\',
  [footnote]: ']',
};
const literals = [
  '=',
  '\\',
  codeBackslash,
  footnote,
  '-',
  '+',
  '#',
  '>',
  '|',
  '.',
  ')',
  '$',
  '!',
];
const inlineCode = 16;

const endsWithBackslash = (node: JsonNode): boolean =>
  node.type === 'text' && node.text?.endsWith('\\') === true;

function isPlainText(node: JsonNode | undefined): node is { text: string } {
  return (
    node?.type === 'text' &&
    typeof node.text === 'string' &&
    !(Number(node.format) & inlineCode)
  );
}

function createStandIns(json: string): StandIns {
  const standIns: StandIns = new Map();
  let code = 0x2e_00;
  for (const literal of literals) {
    while (
      json.includes(String.fromCharCode(code)) ||
      !/\p{Po}/u.test(String.fromCharCode(code))
    )
      code += 1;
    standIns.set(literal, String.fromCharCode(code));
    code += 1;
  }
  return standIns;
}

/** Replaces the last character of a block start such as `- ` or `1. `. */
function protectLineStart(line: JsonNode[], standIns: StandIns): void {
  const text = line
    .map((node) => {
      if (node.type === 'tab') return '\t';
      return isPlainText(node) ? node.text : '\uFFFC';
    })
    .join('');
  const note = footnoteStart.exec(text);
  const match = note ?? blockStart.exec(text);
  if (!match) return;
  let offset = match[0].length - 1;
  for (const node of line) {
    if (node.type === 'tab') {
      offset -= 1;
      continue;
    }
    if (!isPlainText(node)) return;
    const literal = node.text[offset];
    if (literal !== undefined) {
      node.text =
        node.text.slice(0, offset) +
        (standIns.get(note ? footnote : literal) ?? literal) +
        node.text.slice(offset + 1);
      return;
    }
    offset -= node.text.length;
  }
}

/** A heading is one line in Markdown, and an empty line ends a list entry. */
function joinLines(node: JsonNode): void {
  const { children } = node;
  if (!children) return;
  const isBreak = (child?: JsonNode) => child?.type === 'linebreak';
  if (node.type === 'heading')
    node.children = children.map((child) =>
      isBreak(child) ? { type: 'text', version: 1, text: ' ' } : child
    );
  else if (node.type === 'listitem')
    node.children = children.filter(
      (child, index) => !(isBreak(child) && isBreak(children[index + 1]))
    );
  node.children?.forEach(joinLines);
}

function protectChildren(children: JsonNode[], standIns: StandIns): void {
  let line: JsonNode[] = [];
  let previous: { text: string } | undefined;
  for (const [index, child] of children.entries()) {
    if (child.type === 'linebreak') {
      protectLineStart(line, standIns);
      line = [];
      previous = undefined;
      continue;
    }
    line.push(child);
    if (endsWithBackslash(child) && children[index + 1]?.type === 'linebreak') {
      const key = isPlainText(child) ? '\\' : codeBackslash;
      child.text = `${child.text?.slice(0, -1)}${standIns.get(key)}`;
    }
    if (!isPlainText(child)) {
      previous = undefined;
      if (child.type !== 'code' && child.children)
        protectChildren(child.children, standIns);
      continue;
    }
    const equals = standIns.get('=') ?? '=';
    child.text = child.text.replaceAll('==', `=${equals}`);
    if (previous?.text.endsWith('=') && child.text.startsWith('='))
      child.text = equals + child.text.slice(1);
    // `!` in front of a bracket or a link would make an image.
    const exclamation = standIns.get('!') ?? '!';
    child.text = child.text.replaceAll('![', `${exclamation}[`);
    if (child.text.endsWith('!') && children[index + 1]?.type === 'link')
      child.text = child.text.slice(0, -1) + exclamation;
    previous = child;
  }
  protectLineStart(line, standIns);
}

/** Returns null when no text in the document needs protection. */
export function protectLiterals(state: SerializedEditorState): {
  json: string;
  restore: (markdown: string) => string;
} | null {
  const source = JSON.stringify(state);
  const standIns = createStandIns(source);
  const copy = JSON.parse(source) as { root: JsonNode };
  joinLines(copy.root);
  protectChildren(copy.root.children ?? [], standIns);
  const json = JSON.stringify(copy);
  if (json === source) return null;
  return {
    json,
    restore: (markdown) => {
      // A line may not end in a backslash: that is itself a line break. Two
      // spaces end the line instead, after any closing marks.
      const backslashes = ['\\', codeBackslash]
        .map((literal) => standIns.get(literal))
        .join('');
      let output = markdown.replace(
        new RegExp(`([${backslashes}][ *_~=\`]*?) *(?=\\n|<br>)`, 'gu'),
        '$1  '
      );
      for (const [literal, standIn] of standIns)
        output = output.replaceAll(
          standIn,
          () => escapes[literal] ?? `\\${literal}`
        );
      return output;
    },
  };
}
