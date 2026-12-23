import { DocxError } from './errors.ts';
import type { Pace } from './pace.ts';
import { pick, type XmlElement } from './xml.ts';
import { canonicalPrefix } from './xml-names.ts';

/** The prefixes in force, and the full names already worked out for them. */
interface Scope {
  prefixes: ReadonlyMap<string, string>;
  /** Asked for prefixes this one does not declare. */
  outer?: Scope;
  /** How many scopes are around it. */
  depth: number;
  names: Map<string, string>;
}

const maxDepth = 400;
/** Elements around each other that declare prefixes. Word uses about ten. */
const maxScopes = 60;

const tooDeep = () =>
  new DocxError('damaged', 'Its parts are nested too deeply.');
const damaged = () => new DocxError('damaged', 'Its text is not valid XML.');

const entities: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  quot: '"',
};

function decode(value: string): string {
  if (!value.includes('&')) return value;
  return value.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|\w{1,8});/gi, (all, name) => {
    if (name[0] !== '#') return pick(entities, name) ?? all;
    const code = /^#x/i.test(name)
      ? Number.parseInt(name.slice(2), 16)
      : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });
}

const attributePattern = /\s*([^\s="'<>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;

function readAttributes(source: string): [string, string][] {
  const found: [string, string][] = [];
  attributePattern.lastIndex = 0;
  let end = 0;
  for (;;) {
    const match = attributePattern.exec(source);
    if (!match) break;
    found.push([match[1], decode(match[2] ?? match[3])]);
    end = attributePattern.lastIndex;
  }
  if (source.slice(end).trim()) throw damaged();
  return found;
}

function lookUp(scope: Scope, prefix: string): string | undefined {
  for (let at: Scope | undefined = scope; at; at = at.outer) {
    const found = at.prefixes.get(prefix);
    if (found !== undefined) return found;
  }
  return undefined;
}

function qualify(name: string, scope: Scope, isAttribute: boolean): string {
  const at = name.indexOf(':');
  if (at < 0 && isAttribute) return name;
  const known = scope.names.get(name);
  if (known) return known;
  const prefix = lookUp(scope, at < 0 ? '' : name.slice(0, at)) ?? '?';
  const full = `${prefix}:${name.slice(at + 1)}`;
  scope.names.set(name, full);
  return full;
}

function innerScope(scope: Scope, attributes: [string, string][]): Scope {
  const declared = attributes.filter(([name]) => /^xmlns(?::|$)/.test(name));
  if (!declared.length) return scope;
  const prefixes = new Map(
    declared.map(([name, uri]) => [name.slice(6), canonicalPrefix(uri)])
  );
  const depth = scope.depth + 1;
  if (depth > maxScopes) throw tooDeep();
  return { prefixes, outer: scope, depth, names: new Map() };
}

/** Drawings we read ourselves. For anything else the file has a fallback. */
const understood = new Set(['w14', 'w15', 'wp14', 'wps', 'wpg']);

function chooseAlternative(element: XmlElement): XmlElement[] {
  const choice = element.children.find(
    ({ name, attributes }) =>
      name === 'mc:Fallback' ||
      (name === 'mc:Choice' && attributes.understood === 'yes')
  );
  return choice?.children ?? [];
}

const keepsText = /:(?:t|delText|instrText|posOffset|align)$/;

class TreeBuilder {
  readonly root: XmlElement = {
    name: '',
    attributes: {},
    children: [],
    text: '',
  };
  private readonly open: { element: XmlElement; scope: Scope; tag: string }[] =
    [
      {
        element: this.root,
        scope: {
          prefixes: new Map([['xml', 'xml']]),
          depth: 0,
          names: new Map(),
        },
        tag: '',
      },
    ];

  get isDone() {
    return this.open.length === 1;
  }

  private get top() {
    return this.open[this.open.length - 1];
  }

  text(value: string) {
    const { element } = this.top;
    if (value && keepsText.test(element.name)) element.text += value;
  }

  start(tag: string, source: string, isEmpty: boolean) {
    const list = source.trim() ? readAttributes(source) : [];
    const scope = innerScope(this.top.scope, list);
    const attributes: Record<string, string> = Object.create(null);
    for (const [name, value] of list)
      if (!name.startsWith('xmlns'))
        attributes[qualify(name, scope, true)] = value;
    const element: XmlElement = {
      name: qualify(tag, scope, false),
      attributes,
      children: [],
      text: '',
    };
    if (element.name === 'mc:Choice') {
      const required = (attributes.Requires ?? '').split(/\s+/);
      if (required.every((p) => understood.has(lookUp(scope, p) ?? '')))
        attributes.understood = 'yes';
    }
    if (this.open.length > maxDepth) throw tooDeep();
    this.open.push({ element, scope, tag });
    if (isEmpty) this.end(tag);
  }

  end(tag: string) {
    const { element, tag: opened } = this.top;
    if (this.isDone || opened !== tag) throw damaged();
    this.open.pop();
    const parent = this.top.element;
    if (element.name === 'mc:AlternateContent')
      for (const child of chooseAlternative(element))
        parent.children.push(child);
    else parent.children.push(element);
  }
}

const tagPattern = /<(\/?)([^\s/>"'=<]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/y;

/** Reads a comment, `<?…?>` or CDATA. Returns where it ends. */
function readMarkup(source: string, at: number, tree: TreeBuilder): number {
  const [open, close] = source.startsWith('<!--', at)
    ? ['<!--', '-->']
    : source.startsWith('<![CDATA[', at)
      ? ['<![CDATA[', ']]>']
      : ['<?', '?>'];
  if (!source.startsWith(open, at))
    throw new DocxError('damaged', 'It declares its own XML entities.');
  const end = source.indexOf(close, at + open.length);
  if (end < 0) throw damaged();
  if (open === '<![CDATA[') tree.text(source.slice(at + open.length, end));
  return end + close.length;
}

/** A small reader for the XML that Word writes. It never loads anything. */
export async function parseXml(
  source: string,
  pace: Pace
): Promise<XmlElement> {
  const tree = new TreeBuilder();
  let at = 0;
  for (let count = 0; ; count++) {
    if (count % 64 === 0 && pace.due()) await pace.rest();
    const next = source.indexOf('<', at);
    if (next < 0) break;
    if (next > at) tree.text(decode(source.slice(at, next)));
    const second = source[next + 1];
    if (second === '!' || second === '?') {
      at = readMarkup(source, next, tree);
      continue;
    }
    tagPattern.lastIndex = next;
    const match = tagPattern.exec(source);
    if (!match) throw damaged();
    if (match[1]) tree.end(match[2]);
    else tree.start(match[2], match[3], match[4] === '/');
    at = tagPattern.lastIndex;
  }
  const [root] = tree.root.children;
  if (!tree.isDone || !root) throw damaged();
  return root;
}

/** Word writes UTF-8. Other writers may use UTF-16, with a mark in front. */
export function decodeXml(bytes: Uint8Array): string {
  const [first, second] = bytes;
  const encoding =
    first === 0xff && second === 0xfe
      ? 'utf-16le'
      : first === 0xfe && second === 0xff
        ? 'utf-16be'
        : 'utf-8';
  return new TextDecoder(encoding).decode(bytes);
}
