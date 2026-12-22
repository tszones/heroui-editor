import { BlockList } from './block-list.ts';
import {
  type EditorJsParts,
  readable,
  readEditorJsFrame,
  toggleEnd,
} from './editorjs-frames.ts';
import { readEditorJsList } from './editorjs-list.ts';
import { readEditorJsMedia, readEditorJsTable } from './editorjs-media.ts';
import {
  alignmentOf,
  type EditorJsBlock,
  type EditorJsKind,
  editorJsKind,
  isEditorJsBlock,
  settings,
  wordsOf,
} from './editorjs-props.ts';
import { section } from './frames.ts';
import { readHtml } from './html-inline.ts';
import { isInline, type Run } from './inline.ts';
import {
  codeBlock,
  divider,
  equation,
  heading,
  lineBreak,
  paragraph,
  quote,
  text,
} from './nodes.ts';
import {
  type BlockLook,
  blockLook,
  isRecord,
  type JsonNode,
  type MigrationContext,
} from './types.ts';

type Data = Record<string, unknown>;

/** What is read from the blocks that hold text. Anything else is listed. */
const textFields: Partial<Record<EditorJsKind, string[]>> = {
  paragraph: ['text', 'alignment'],
  header: ['text', 'level', 'alignment'],
  quote: ['text', 'caption', 'alignment'],
  list: ['items', 'style', 'meta', 'start', 'type'],
  code: ['code', 'language', 'languageCode', 'caption'],
};

export class EditorJsReader {
  private out = new BlockList();

  constructor(private context: MigrationContext) {}

  /** `first` is the place of the first block when earlier ones are left out. */
  read(
    blocks: readonly EditorJsBlock[],
    path = 'blocks',
    first = 0
  ): JsonNode[] {
    let next = 0;
    blocks.forEach((block, index) => {
      if (index < next) return;
      const at = `${path}[${first + index}]`;
      next = toggleEnd(blocks, index);
      const inside = blocks.slice(index + 1, next);
      if (inside.length) this.toggle(block, inside, at, path, first + index);
      else this.block(block, at);
      this.out.endList();
      const tunes = settings(block.tunes ?? {}, []).filter(
        ([, tune]) => !(isRecord(tune) && typeof tune.alignment === 'string')
      );
      if (tunes.length)
        this.context.report.add(
          'block-format removed',
          { tunes: Object.fromEntries(tunes) },
          at
        );
    });
    return this.out.blocks;
  }

  private toggle(
    { type, data }: EditorJsBlock,
    inside: readonly EditorJsBlock[],
    at: string,
    path: string,
    index: number
  ) {
    const { text: title, items, fk, ...rest } = data;
    const reader = new EditorJsReader(this.context);
    const head = this.parts.line(wordsOf(title), at, (nodes) =>
      paragraph(nodes)
    );
    const body = reader.read(inside, path, index + 1);
    this.out.add(section(type, rest, head, body, at, this.context));
  }

  private block(block: EditorJsBlock, at: string) {
    const { type, data } = block;
    const look = blockLook(alignmentOf(block));
    const kind = editorJsKind(block);
    const line = (value: unknown) => this.html(value, at);
    const used = textFields[kind];
    const rest = used ? settings(data, used) : [];
    if (rest.length)
      this.context.report.add(
        'block-format removed',
        Object.fromEntries(rest),
        at
      );
    if (kind === 'paragraph')
      this.out.runs(line(data.text), (nodes) => paragraph(nodes, look));
    else if (kind === 'header')
      this.out.runs(line(data.text), (nodes) =>
        heading(Number(data.level) || 2, nodes, look)
      );
    else if (kind === 'quote') this.quote(data, look, at);
    else if (kind === 'list')
      readEditorJsList(block, at, this.out, this.context);
    else if (kind === 'table')
      this.out.add(...readEditorJsTable(data, at, this.context));
    else if (kind === 'divider') this.out.add(divider());
    else if (kind === 'code') {
      const language = wordsOf(data.language) || wordsOf(data.languageCode);
      this.out.add(codeBlock(wordsOf(data.code), language));
      this.caption(data.caption, look, at);
    } else if (kind === 'math') {
      const latex = [data.math, data.latex, data.formula, data.text];
      const source = latex.map(wordsOf).find((value) => value.trim());
      if (source) this.out.add(equation(source, false));
    } else if (kind === 'custom' || kind === 'raw') this.custom(block, at);
    else {
      this.out.add(...readEditorJsMedia(kind, block, at, this.context));
      if (kind !== 'link' && kind !== 'attaches' && kind !== 'audio')
        this.caption(data.caption, look, at);
    }
  }

  private html(value: unknown, at: string): Run[] {
    return readHtml(wordsOf(value), at, this.context);
  }

  private caption(value: unknown, look: BlockLook, at: string) {
    if (wordsOf(value).trim())
      this.out.runs(this.html(value, at), (nodes) => paragraph(nodes, look));
  }

  private quote(data: Data, look: BlockLook, at: string) {
    const children: JsonNode[] = [];
    for (const value of [data.text, data.caption])
      for (const run of this.html(value, at)) {
        if ('block' in run) this.out.add(run.block);
        else {
          if (children.length) children.push(lineBreak());
          children.push(...run.inline);
        }
      }
    this.out.add(quote(children, look));
  }

  /** A tool the editor does not know: its text stays, its frame does not. */
  private custom(block: EditorJsBlock, at: string) {
    const { type, data } = block;
    const { report, options } = this.context;
    const own = options.convertEmbed?.(type, data);
    const framed =
      !own && readEditorJsFrame(block, at, this.context, this.parts);
    if (own) {
      const nodes =
        typeof own === 'string' ? text(own) : ([own].flat() as JsonNode[]);
      if (nodes.every(isInline)) this.out.add(paragraph(nodes));
      else this.out.add(...nodes);
    } else if (typeof data.html === 'string' && data.html.trim()) {
      report.add('embed changed', { [type]: data }, at);
      this.out.add(codeBlock(data.html, 'html'));
    } else if (framed) this.out.add(...framed);
    else if (this.words(data, at + '.data'))
      report.add('block-format removed', { type, data }, at);
    else report.add('embed removed', { [type]: data }, at);
  }

  private get parts(): EditorJsParts {
    const inside = () => new EditorJsReader(this.context);
    return {
      blocks: (blocks, at) => inside().read(blocks.filter(isEditorJsBlock), at),
      line: (html, at, make) => {
        const { out } = inside();
        out.runs(this.html(html, at), make);
        return out.blocks;
      },
      words: (data, at) => {
        const reader = inside();
        reader.words(data, at);
        return reader.out.blocks;
      },
    };
  }

  /** Reads every text and every nested document in the data of a tool. */
  private words(value: unknown, at: string): boolean {
    if (Array.isArray(value))
      return value
        .map((item, index) => this.words(item, `${at}[${index}]`))
        .includes(true);
    if (!isRecord(value)) return false;
    if (Array.isArray(value.blocks)) {
      const inside = new EditorJsReader(this.context).read(
        value.blocks.filter(isEditorJsBlock),
        at + '.blocks'
      );
      this.out.add(...inside);
      return inside.length > 0;
    }
    let found = false;
    for (const [name, field] of Object.entries(value)) {
      const place = `${at}.${name}`;
      if (typeof field !== 'string') found = this.words(field, place) || found;
      else if (readable.test(name) && field.trim()) {
        this.out.runs(this.html(field, place), (nodes) => paragraph(nodes));
        found = true;
      }
    }
    return found;
  }
}
