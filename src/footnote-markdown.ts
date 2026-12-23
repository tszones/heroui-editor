import type { TextMatchTransformer } from '@lexical/markdown';
import {
  $getEditor,
  $getRoot,
  $setState,
  type EditorState,
  type LexicalEditor,
} from 'lexical';
import { parseBlockData } from './block-data.ts';
import {
  $footnoteNumberOf,
  $footnotesOf,
  $getFootnoteLook,
  footnoteLookState,
} from './footnote-data.ts';
import { type FootnoteLook, isFootnoteLook } from './footnote-look.ts';
import {
  $createFootnoteNode,
  $isFootnoteNode,
  FootnoteNode,
} from './footnote-node.tsx';

export interface PreparedFootnotes {
  source: string;
  definitions: Map<string, string>;
  look?: FootnoteLook;
}

const definition = /^ {0,3}\[\^([^\s\]]+)\]:[ \t]*(.*)$/;
const lookComment = /^ {0,3}<!-- footnotes(?: (\{.*\}))? -->[ \t]*$/;
const fence = /^ {0,3}(`{3,}|~{3,})/;
const continuation = /^(?: {4}|\t| {2,3})/;

/** Takes the footnote definitions out of Markdown, outside code fences. */
export function prepareFootnotes(source: string): PreparedFootnotes {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const definitions = new Map<string, string>();
  const kept: string[] = [];
  let open = '';
  let look: FootnoteLook | undefined;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? '';
    const mark = fence.exec(line)?.[1];
    if (open) {
      kept.push(line);
      if (mark?.startsWith(open) && line.trim() === mark) open = '';
      continue;
    }
    if (mark) {
      open = mark;
      kept.push(line);
      continue;
    }
    const comment = lookComment.exec(line);
    if (comment) {
      const data = parseBlockData(comment[1]);
      if (isFootnoteLook(data?.look)) look = data.look;
      continue;
    }
    const start = definition.exec(line);
    if (!start) {
      if (comment) continue;
      kept.push(line);
      continue;
    }
    const label = start[1] ?? '';
    const parts = [start[2] ?? ''];
    let next = index + 1;
    while (next < lines.length) {
      const following = lines[next] ?? '';
      if (continuation.test(following)) {
        parts.push(following.replace(continuation, ''));
        next++;
        continue;
      }
      if (
        !following.trim() &&
        next + 1 < lines.length &&
        continuation.test(lines[next + 1] ?? '')
      ) {
        parts.push('');
        next++;
        continue;
      }
      break;
    }
    if (label) definitions.set(label, parts.join('\n').trim());
    index = next - 1;
  }
  return {
    source: kept.join('\n'),
    definitions,
    ...(look ? { look } : {}),
  };
}

const definitions = new WeakMap<LexicalEditor, Map<string, string>>();

/** Runs a Markdown import with the definitions that the references need. */
export function withFootnotes(
  editor: LexicalEditor,
  source: string,
  run: (source: string) => void
): void {
  if (!editor.hasNodes([FootnoteNode])) {
    run(source);
    return;
  }
  const prepared = prepareFootnotes(source);
  definitions.set(editor, prepared.definitions);
  try {
    run(prepared.source);
    if (prepared.look) $setState($getRoot(), footnoteLookState, prepared.look);
    else if ($footnotesOf($getRoot()).length > 0)
      $setState($getRoot(), footnoteLookState, 'end');
  } finally {
    definitions.delete(editor);
  }
}

export const footnoteTransformer: TextMatchTransformer = {
  type: 'text-match',
  dependencies: [FootnoteNode],
  importRegExp: /(?<!\\)\[\^([^\]\s]+)\]/,
  regExp: /\[\^([^\]\s]+)\]$/,
  replace(node, match) {
    const note = definitions.get($getEditor())?.get(match[1] ?? '');
    if (note === undefined) return;
    node.replace($createFootnoteNode(note));
  },
  export(node) {
    if (!$isFootnoteNode(node)) return null;
    return `[^${$footnoteNumberOf(node)}]`;
  },
};

/** The footnote definitions written after the Markdown text. */
export function footnoteMarkdown(
  editor: LexicalEditor,
  state: EditorState
): string {
  const { notes, look } = state.read(
    () => ({
      notes: $footnotesOf($getRoot()).map(({ number, note }) => ({
        number,
        note,
      })),
      look: $getFootnoteLook(),
    }),
    { editor }
  );
  if (notes.length === 0) return '';
  const lines: string[] = [];
  if (look === 'side') lines.push('<!-- footnotes {"look":"side"} -->');
  for (const { number, note } of notes) {
    const text = note.trim().replace(/\r\n?/g, '\n');
    lines.push(
      `[^${number}]:${text ? ` ${text.replaceAll('\n', '\n    ')}` : ''}`
    );
  }
  return `\n\n${lines.join('\n')}`;
}
