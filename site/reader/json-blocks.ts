import type { SerializedEditorState, SerializedLexicalNode } from 'lexical';

export { attachment, video } from './json-files.ts';

/** Shorthand for the JSON the editor saves. Each helper returns one node. */
export type Json = { type: string; [key: string]: unknown };
export type Inline = Json | string;

const block = { direction: null, format: '', indent: 0, version: 1 };

const formats = {
  bold: 1,
  italic: 2,
  strikethrough: 4,
  underline: 8,
  code: 16,
  subscript: 32,
  superscript: 64,
  highlight: 128,
};

export function text(
  value: string,
  marks: (keyof typeof formats)[] = [],
  style = ''
): Json {
  const format = marks.reduce((sum, mark) => sum + formats[mark], 0);
  return {
    type: 'text',
    text: value,
    format,
    style,
    detail: 0,
    mode: 'normal',
    version: 1,
  };
}

const inline = (children: Inline[]) =>
  children.map((child) => (typeof child === 'string' ? text(child) : child));

export const br = (): Json => ({ type: 'linebreak', version: 1 });
export const hr = (): Json => ({ type: 'horizontalrule', version: 1 });

export const p = (...children: Inline[]): Json => ({
  ...block,
  type: 'paragraph',
  textFormat: 0,
  textStyle: '',
  children: inline(children),
});

export const aligned = (
  format: 'center' | 'end' | 'justify',
  ...children: Inline[]
): Json => ({ ...p(...children), format });

export const heading = (level: number, ...children: Inline[]): Json => ({
  ...block,
  type: 'heading',
  tag: `h${level}`,
  children: inline(children),
});

export const quote = (...children: Inline[]): Json => ({
  ...block,
  type: 'quote',
  children: inline(children),
});

export const pullQuote = (...children: Inline[]): Json => ({
  ...block,
  type: 'pull-quote',
  children: inline(children),
});

export const link = (url: string, ...children: Inline[]): Json => ({
  ...block,
  type: 'link',
  url,
  rel: 'noreferrer',
  target: null,
  title: null,
  children: inline(children),
});

export function code(language: string | null, source: string): Json {
  const children = source
    .split('\n')
    .flatMap((line, index) => [
      ...(index ? [br()] : []),
      ...(line ? [{ ...text(line), type: 'code-highlight' }] : []),
    ]);
  return { ...block, type: 'code', language, children };
}

export type Item = { content: Inline[]; checked?: boolean; nested?: Json };

export const item = (...content: Inline[]): Item => ({ content });
export const task = (checked: boolean, ...content: Inline[]): Item => ({
  content,
  checked,
});

export function list(
  kind: 'bullet' | 'number' | 'check',
  items: Item[],
  start = 1
): Json {
  let value = start;
  const children = items.flatMap((entry) => {
    const own = {
      ...block,
      type: 'listitem',
      ...(kind === 'check' ? { checked: entry.checked === true } : {}),
      value: value++,
      children: inline(entry.content),
    };
    if (!entry.nested) return [own];
    // Lexical stores a nested list in an item of its own.
    return [
      own,
      { ...block, type: 'listitem', value, children: [entry.nested] },
    ];
  });
  return {
    ...block,
    type: 'list',
    listType: kind,
    start,
    tag: kind === 'number' ? 'ol' : 'ul',
    children,
  };
}

export function table(rows: Inline[][], headerColumn = false): Json {
  return {
    ...block,
    type: 'table',
    children: rows.map((cells, row) => ({
      ...block,
      type: 'tablerow',
      children: cells.map((cell, column) => ({
        ...block,
        type: 'tablecell',
        backgroundColor: null,
        colSpan: 1,
        rowSpan: 1,
        headerState: (row === 0 ? 1 : 0) + (headerColumn && !column ? 2 : 0),
        children: [p(cell)],
      })),
    })),
  };
}

const lanes = ['first', 'second', 'third', 'fourth', 'fifth'];

export function region(
  layout: 'split' | 'columns' | 'sideBySide' | 'card' | 'collapsible',
  ...contents: Json[][]
): Json {
  return {
    ...block,
    type: 'split',
    ...(layout === 'split' ? {} : { layout }),
    ...(layout === 'collapsible' ? { open: true } : {}),
    children: contents.map((children, index) => ({
      ...block,
      type: 'split-lane',
      lane: lanes[index],
      children,
    })),
  };
}

export const image = (
  src: string,
  altText: string,
  width: number,
  height: number,
  { caption, ...layout }: { caption?: Inline[]; [field: string]: unknown } = {}
): Json => ({
  type: 'image',
  version: 1,
  src,
  altText,
  width,
  height,
  ...layout,
  ...(caption && { $slots: { caption: p(...caption) } }),
});

export const embed = (url: string): Json => ({
  type: 'media-embed',
  version: 1,
  url,
});

export const equation = (latex: string, isInline = false): Json => ({
  type: 'equation',
  version: 1,
  latex,
  inline: isInline,
});

export const ruby = (base: string, reading: string): Json => ({
  type: 'ruby',
  version: 1,
  text: base,
  reading,
});

export const poll = (
  question: string,
  options: string[],
  selected: string[]
): Json => ({
  type: 'feedback',
  version: 1,
  feedback: { kind: 'poll', text: question, options, selected },
});

export const review = (value: string, rating: number): Json => ({
  type: 'feedback',
  version: 1,
  feedback: { kind: 'review', text: value, rating },
});

export function documentOf(...children: Json[]): SerializedEditorState {
  return {
    root: {
      children: children as SerializedLexicalNode[],
      direction: null,
      format: '',
      indent: 0,
      type: 'root',
      version: 1,
    },
  };
}
