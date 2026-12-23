import { divider, editorState } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import { BlockReader } from './blocks.ts';
import { measureBody } from './body.ts';
import { Comments } from './comments.ts';
import type { DocxContext, DocxOptions, DocxResult } from './context.ts';
import { DocxError } from './errors.ts';
import { Notations } from './footnotes.ts';
import { Pictures } from './images.ts';
import { Numbering } from './numbering.ts';
import { makePace } from './pace.ts';
import { type DocxInput, DocxPackage, type Relations } from './package.ts';
import { DocxReport } from './report.ts';
import { Styles } from './styles.ts';
import { child, childrenOf, plainText, type XmlElement } from './xml.ts';

/** Room for text between the margins, in px. A4 with Word's margins is 602. */
function textWidth(body: XmlElement): number {
  const section = child(body, 'w:sectPr');
  const size = child(section, 'w:pgSz')?.attributes;
  const margins = child(section, 'w:pgMar')?.attributes;
  const room =
    Number(size?.['w:w']) -
    Number(margins?.['w:left'] ?? 0) -
    Number(margins?.['w:right'] ?? 0);
  return room > 1000 ? room / 15 : 602;
}

async function readContext(
  file: DocxPackage,
  body: XmlElement,
  relations: Relations,
  options: DocxOptions
): Promise<DocxContext> {
  const report = new DocxReport();
  const part = (kind: string) => file.related(relations, kind);
  const styles = new Styles(await part('styles'));
  const pictures = new Pictures(file, report);
  await pictures.load(relations);
  return {
    options: {
      resolveUrl: (url, kind) =>
        kind === 'link' ? options.resolveUrl?.(url, kind) : null,
    },
    report,
    suggest: options.changes === 'suggest',
    styles,
    numbering: new Numbering(await part('numbering')),
    comments: new Comments(
      await part('comments'),
      await part('commentsExtended'),
      report
    ),
    notations: new Notations(await part('footnotes'), await part('endnotes')),
    pictures,
    relations,
    textWidth: textWidth(body),
    missing: { cells: 0 },
    ...measureBody(body, { styles }),
  };
}

/** Notes at the end, as a numbered list. A note can refer to another note. */
async function readNotations(
  file: DocxPackage,
  context: DocxContext,
  main: Relations
): Promise<JsonNode[]> {
  const { notations, pictures } = context;
  const items: JsonNode[] = [];
  const loaded = new Map<string, Relations>();
  for (const { number, kind, element } of notations.list) {
    if (file.pace.due()) await file.pace.rest();
    let relations = loaded.get(kind);
    if (!relations) {
      const part = [...main.values()].find((item) => item.kind === kind + 's');
      relations = part ? await file.relations(part.target) : new Map();
      loaded.set(kind, relations);
      await pictures.load(relations);
    }
    const reader = new BlockReader(
      { ...context, relations },
      { at: `${kind} ${number}`, room: context.textWidth, isInner: true }
    );
    reader.read(element);
    items.push(...notationItem(reader.finish(), number));
  }
  return items.length ? [divider(), ...joinLists(items)] : [];
}

function notationItem(blocks: JsonNode[], number: number): JsonNode[] {
  const [first, ...rest] = blocks;
  const isLine = first?.type === 'paragraph';
  const item: JsonNode = {
    type: 'listitem',
    version: 1,
    children: isLine ? withoutGap(first.children ?? []) : [],
    direction: isLine ? (first.direction ?? null) : null,
    format: '',
    indent: 0,
    value: number,
  };
  const list: JsonNode = {
    type: 'list',
    version: 1,
    children: [item],
    direction: null,
    format: '',
    indent: 0,
    listType: 'number',
    start: number,
    tag: 'ol',
  };
  return [list, ...(isLine || !first ? rest : blocks)];
}

/** Word puts a space between the number of a note and its text. */
function withoutGap([first, ...rest]: JsonNode[]): JsonNode[] {
  if (first?.type === 'tab') return withoutGap(rest);
  if (typeof first?.text !== 'string') return first ? [first, ...rest] : rest;
  const text = first.text.trimStart();
  return text ? [{ ...first, text }, ...rest] : withoutGap(rest);
}

/** Lists next to each other that only differ in where they start. */
function joinLists(blocks: JsonNode[]): JsonNode[] {
  const out: JsonNode[] = [];
  for (const block of blocks) {
    const last = out.at(-1);
    if (last?.type === 'list' && block.type === 'list')
      last.children?.push(...(block.children ?? []));
    else out.push(block);
  }
  return out;
}

async function reportHeaders(
  file: DocxPackage,
  relations: Relations,
  report: DocxReport
) {
  const seen = new Set<string>();
  for (const { kind, target, external } of relations.values()) {
    if (external || !/^(?:header|footer)$/.test(kind)) continue;
    if (seen.has(target)) continue;
    seen.add(target);
    const words = plainText(await file.xml(target));
    // Page numbers alone are not worth a note.
    if (/\p{L}/u.test(words)) report.note('header-footer removed', words, kind);
  }
}

const hasBody = (root: XmlElement) => root.name === 'w:document';

/**
 * Reads a Word document (.docx) into a document for the editor. Runs in the
 * browser and on a server. It opens nothing but the file itself: linked
 * pictures are not loaded and macros are not run.
 *
 * Throws a `DocxError` with a `code` when the file cannot be read.
 */
export async function fromDocx(
  input: DocxInput,
  options: DocxOptions = {}
): Promise<DocxResult> {
  try {
    return await readDocument(input, options);
  } catch (error) {
    // Lists and texts longer than the browser can hold.
    if (error instanceof RangeError) throw new DocxError('too-large');
    throw error;
  }
}

async function readDocument(
  input: DocxInput,
  options: DocxOptions
): Promise<DocxResult> {
  const { signal, uploadImage, maxSize } = options;
  signal?.throwIfAborted();
  const pace = makePace(signal);
  const file = await DocxPackage.open(input, pace, maxSize);
  const root = await file.xml(file.mainPart);
  if (!root || !hasBody(root)) throw new DocxError('not-docx');
  // Some writers save more than one. Word shows them all.
  const bodies = childrenOf(root, 'w:body');
  if (!bodies.length) throw new DocxError('damaged', 'It has no text part.');
  const body = {
    ...bodies[0],
    children: bodies.flatMap(({ children }) => children),
  };
  const relations = await file.relations(file.mainPart);
  const context = await readContext(file, body, relations, options);
  const reader = new BlockReader(context, {
    at: 'block ',
    room: context.textWidth,
  });
  for (const block of body.children) {
    if (pace.due()) await pace.rest();
    reader.block(block);
  }
  const blocks = reader.finish();
  blocks.push(...(await readNotations(file, context, relations)));
  await reportHeaders(file, relations, context.report);
  context.comments.reportUnused();
  await context.pictures.finish(uploadImage, signal);
  return { state: editorState(blocks), notes: context.report.everything() };
}

export type { DocxInput };
