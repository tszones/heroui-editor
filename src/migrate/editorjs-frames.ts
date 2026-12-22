import { type EditorJsBlock, settings, wordsOf } from './editorjs-props.ts';
import { callout, columns, frameKind, type Lane, section } from './frames.ts';
import { heading, paragraph } from './nodes.ts';
import { isRecord, type JsonNode, type MigrationContext } from './types.ts';

type Data = Record<string, unknown>;

/** How the converter reads what is inside a tool. */
export interface EditorJsParts {
  /** A document in the data of the tool. */
  blocks: (blocks: readonly unknown[], at: string) => JsonNode[];
  /** One line of HTML. */
  line: (
    html: string,
    at: string,
    make: (nodes: JsonNode[]) => JsonNode
  ) => JsonNode[];
  /** Every text and document in the data. */
  words: (data: Data, at: string) => JsonNode[];
}

/** Fields of a custom tool that hold something to read, in the usual order. */
export const readable =
  /^(?:title|heading|subtitle|name|question|answer|text|message|description|content|quote|caption|label)$/;
const titles = ['title', 'text', 'header', 'question', 'summary', 'label'];
const bodies = ['blocks', 'body', 'content', 'answer', 'message'];

/**
 * `editorjs-toggle-block` keeps the blocks of a toggle after it and saves how
 * many there are. A toggle among them counts as one and has its own.
 */
export function toggleEnd(blocks: readonly EditorJsBlock[], index: number) {
  const { type, data } = blocks[index];
  const isToggle = /^toggle/i.test(type) && typeof data.text === 'string';
  let left = isToggle ? Number(data.items) || 0 : 0;
  let end = index + 1;
  for (; left > 0 && end < blocks.length; left--) end = toggleEnd(blocks, end);
  return end;
}

interface Found {
  blocks: readonly unknown[];
  at: string;
}

/** `{ blocks }`, or an object that keeps one under `content`. */
function documentIn(value: unknown, at: string): Found | undefined {
  if (!isRecord(value)) return undefined;
  if (Array.isArray(value.blocks))
    return { blocks: value.blocks, at: at + '.blocks' };
  return documentIn(value.content, at + '.content');
}

export function readEditorJsFrame(
  { type, data }: EditorJsBlock,
  at: string,
  context: MigrationContext,
  parts: EditorJsParts
): JsonNode[] | undefined {
  const kind = frameKind(type);
  const place = at + '.data';
  if (kind === 'columns') return readColumns(type, data, place, context, parts);
  if (kind === 'callout') {
    const blocks = parts.words(data, place);
    const rest = settings(data, []).filter(
      ([name, value]) => typeof value !== 'string' || !readable.test(name)
    );
    return blocks.length
      ? [callout(type, Object.fromEntries(rest), blocks, at, context)]
      : undefined;
  }
  const groups = Array.isArray(data.items) ? data.items : [];
  if (/^(?:accordion|faq|toggle|collaps)/i.test(type) && groups.length) {
    const { items, ...rest } = data;
    const sections = groups.map((item: unknown, index) =>
      isRecord(item)
        ? readSection(type, item, `${place}.items[${index}]`, context, parts)
        : undefined
    );
    if (!sections.every((item) => item !== undefined)) return undefined;
    const title = wordsOf(data.title);
    const left = settings(rest, ['title']);
    if (left.length)
      context.report.add(
        'frame changed',
        { [type]: Object.fromEntries(left) },
        at
      );
    return [
      ...(title ? parts.line(title, place + '.title', paragraph) : []),
      ...sections,
    ];
  }
  if (kind !== 'section') return undefined;
  const found = readSection(type, data, place, context, parts);
  return found && [found];
}

function readColumns(
  type: string,
  data: Data,
  place: string,
  context: MigrationContext,
  parts: EditorJsParts
): JsonNode[] | undefined {
  const rest: Data = {};
  const lanes: Lane[] = [];
  const add = (value: unknown, at: string) => {
    const found = documentIn(value, at);
    if (!found || !isRecord(value)) return false;
    const { blocks, content, time, version, ...own } = value;
    lanes.push({
      settings: own,
      blocks: parts.blocks(found.blocks, found.at),
    });
    return true;
  };
  for (const [name, value] of Object.entries(data)) {
    const at = `${place}.${name}`;
    const isList =
      Array.isArray(value) && value.every((v) => documentIn(v, at));
    if (isList)
      for (const [index, item] of value.entries()) add(item, `${at}[${index}]`);
    else if (!add(value, at)) rest[name] = value;
  }
  return lanes.length ? columns(type, rest, lanes, place, context) : undefined;
}

/** A title and what it opens. Both can be text or a document. */
function readSection(
  type: string,
  data: Data,
  at: string,
  context: MigrationContext,
  parts: EditorJsParts
): JsonNode | undefined {
  const isFilled = (name: string) =>
    documentIn(data[name], at) || Array.isArray(data[name])
      ? true
      : wordsOf(data[name]).trim() !== '';
  const title = titles.find(isFilled);
  const body = bodies.find((name) => name !== title && isFilled(name));
  if (!title || !body) return undefined;
  const level = Number(data.level);
  const read = (name: string, make: (nodes: JsonNode[]) => JsonNode) => {
    const value = data[name];
    const place = `${at}.${name}`;
    if (Array.isArray(value)) return parts.blocks(value, place);
    const found = documentIn(value, place);
    if (found) return parts.blocks(found.blocks, found.at);
    return parts.line(wordsOf(value), place, make);
  };
  const head = read(title, (nodes) =>
    level ? heading(level, nodes) : paragraph(nodes)
  );
  const inside = read(body, (nodes) => paragraph(nodes));
  const used = new Set([title, body, 'level', 'time', 'version']);
  const rest = Object.entries(data).filter(([name]) => !used.has(name));
  const left = Object.fromEntries(rest);
  return section(type, left, head, inside, at, context);
}
