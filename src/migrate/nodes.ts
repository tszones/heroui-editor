import type { SerializedEditorState } from 'lexical';
import type { BlockLook, JsonNode } from './types.ts';

export const element = (
  type: string,
  children: JsonNode[],
  look: BlockLook = {}
) => ({
  children,
  direction: look.direction ?? null,
  format: look.align ?? '',
  indent: look.indent ?? 0,
  type,
  version: 1,
});

export const paragraph = (
  children: JsonNode[],
  look?: BlockLook
): JsonNode => ({
  ...element('paragraph', children, look),
  textFormat: 0,
  textStyle: '',
});

export const heading = (
  level: number,
  children: JsonNode[],
  look?: BlockLook
): JsonNode => ({
  ...element('heading', children, look),
  tag: 'h' + Math.min(6, Math.max(1, Math.trunc(level))),
});

export const quote = (children: JsonNode[], look?: BlockLook): JsonNode =>
  element('quote', children, look);

export const lineBreak = (): JsonNode => ({ type: 'linebreak', version: 1 });
export const divider = (): JsonNode => ({ type: 'horizontalrule', version: 1 });

/** Where the source of a formula is saved: every editor has its own name. */
export function latexIn(values: Record<string, unknown>) {
  const names = ['latex', 'formula', 'expression', 'equation', 'tex', 'value'];
  const found = [...names, 'content'].map((name) => values[name]);
  return found.find((value) => typeof value === 'string' && value.trim()) as
    | string
    | undefined;
}
export const equation = (latex: string, inline: boolean): JsonNode => ({
  type: 'equation',
  version: 1,
  latex,
  inline,
});

const formatBits = {
  bold: 1,
  italic: 2,
  strike: 4,
  underline: 8,
  code: 16,
  subscript: 32,
  superscript: 64,
} as const;

export type TextMark = keyof typeof formatBits;

/** Text with tabs and line breaks as the nodes the editor itself would save. */
export function text(
  value: string,
  marks: Iterable<TextMark> = [],
  style = ''
): JsonNode[] {
  let format = 0;
  for (const mark of marks) format |= formatBits[mark];
  return value
    .replace(/\r\n?/g, '\n')
    .split(/(\n|\t)/)
    .filter(Boolean)
    .map((part) => {
      if (part === '\n') return lineBreak();
      const tab = part === '\t';
      return {
        detail: tab ? 2 : 0,
        format,
        mode: 'normal',
        style,
        text: part,
        type: tab ? 'tab' : 'text',
        version: 1,
      };
    });
}

export function codeBlock(value: string, language?: string | null): JsonNode {
  const name = language?.trim().toLowerCase();
  const known = name && !/^(?:plain|plaintext|text|auto|true)$/.test(name);
  return {
    ...element('code', text(value)),
    ...(known ? { language: name } : {}),
  };
}

export function editorState(blocks: JsonNode[]): SerializedEditorState {
  const children = blocks.length ? blocks : [paragraph([])];
  return { root: element('root', children) } as SerializedEditorState;
}
