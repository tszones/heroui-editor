import { createEntityId } from '../entity-id.ts';
import type { Run } from '../migrate/inline.ts';
import { link } from '../migrate/media.ts';
import { element, type TextMark, text } from '../migrate/nodes.ts';
import type { JsonNode } from '../migrate/types.ts';
import type { DocxContext } from './context.ts';

/** A tracked change. */
export interface Change {
  kind: 'insert' | 'delete';
  author: string;
}

/** A piece of a line, with everything around it. */
export interface TextAtom {
  kind: 'text';
  /** Words, or a node that sits in the line, such as a formula. */
  value: string | JsonNode;
  marks: TextMark[];
  style: string;
  url?: string;
  change?: Change;
  comments: readonly string[];
}

export type Atom =
  | TextAtom
  | { kind: 'block'; node: JsonNode }
  | { kind: 'check'; checked: boolean };

export const wordsOf = (atoms: readonly Atom[]) =>
  atoms
    .map((atom) =>
      atom.kind === 'text'
        ? typeof atom.value === 'string'
          ? atom.value
          : String(atom.value.latex ?? '')
        : ''
    )
    .join('');

/** Code cannot hold suggestions, so changes in it are accepted. */
export const acceptedOf = (atoms: readonly Atom[]) =>
  atoms.filter(
    (atom) => atom.kind !== 'text' || atom.change?.kind !== 'delete'
  );

export const isBlank = (atoms: readonly Atom[]) =>
  atoms.every(
    (atom) =>
      atom.kind === 'text' &&
      typeof atom.value === 'string' &&
      !atom.value.trim()
  );

/** Spaces at the end of a line are invisible in Word and stay out. */
export function trimEnd(atoms: Atom[]): Atom[] {
  const out = [...atoms];
  for (;;) {
    const last = out.at(-1);
    if (last?.kind !== 'text' || typeof last.value !== 'string') return out;
    const value = last.value.replace(/[ \t\n]+$/, '');
    if (value === last.value) return out;
    out.pop();
    if (value) out.push({ ...last, value });
  }
}

interface Suggestion {
  id: string;
  change: 'insert' | 'delete' | 'replace';
}

/** One edit is often saved in many parts. Deleting and typing is a replace. */
function pairChanges(atoms: readonly TextAtom[]) {
  const found = new Map<TextAtom, Suggestion>();
  let last: { change: Change; suggestion: Suggestion } | null = null;
  for (const atom of atoms) {
    const { change } = atom;
    if (!change) {
      last = null;
      continue;
    }
    const isSame = last?.change.author === change.author;
    if (last && isSame && last.change.kind === change.kind)
      found.set(atom, last.suggestion);
    else if (last && isSame && last.change.kind === 'delete') {
      last.suggestion.change = 'replace';
      last = { change, suggestion: last.suggestion };
      found.set(atom, last.suggestion);
    } else {
      last = {
        change,
        suggestion: { id: createEntityId('suggestion'), change: change.kind },
      };
      found.set(atom, last.suggestion);
    }
  }
  return found;
}

/** Joins neighbors that look the same, as the editor does when you type. */
function joinText(atoms: readonly TextAtom[]): JsonNode[] {
  const out: JsonNode[] = [];
  for (let i = 0; i < atoms.length; ) {
    const { value, marks, style } = atoms[i];
    if (typeof value !== 'string') {
      out.push(value);
      i++;
      continue;
    }
    const look = marks.join();
    let words = '';
    for (; i < atoms.length; i++) {
      const next = atoms[i];
      if (typeof next.value !== 'string') break;
      if (next.style !== style || next.marks.join() !== look) break;
      words += next.value;
    }
    out.push(...text(words, marks, style));
  }
  return out;
}

export interface Assembly {
  context: DocxContext;
  at: string;
  /** The whole block goes when these deletions are accepted. */
  scope?: 'text' | 'block';
}

type Wrapper = { key: string; wrap: (nodes: JsonNode[]) => JsonNode[] };

function wrappersOf(
  atom: TextAtom,
  suggestions: Map<TextAtom, Suggestion>,
  { context, at, scope = 'text' }: Assembly
): Wrapper[] {
  const wrappers: Wrapper[] = atom.comments.map((id) => ({
    key: 'comment ' + id,
    wrap: (nodes) => context.comments.mark(id, nodes, nodeWords(nodes)),
  }));
  const suggestion = suggestions.get(atom);
  if (suggestion && atom.change) {
    const role = atom.change.kind;
    wrappers.push({
      key: `${role} ${suggestion.id}`,
      wrap: (nodes) => [
        {
          ...element('heroui-suggestion-mark', nodes),
          suggestionId: suggestion.id,
          change: suggestion.change,
          scope,
          role,
        },
      ],
    });
  }
  const { url } = atom;
  if (url)
    wrappers.push({
      key: 'link ' + url,
      wrap: (nodes) => link({ url }, nodes, at, context),
    });
  return wrappers;
}

const nodeWords = (nodes: readonly JsonNode[]): string =>
  nodes
    .map((node) =>
      node.type === 'linebreak'
        ? ' '
        : String(node.text ?? node.latex ?? '') + nodeWords(node.children ?? [])
    )
    .join('');

/** Comments go outside suggestions, and those outside links. */
export function assemble(
  atoms: readonly TextAtom[],
  assembly: Assembly
): JsonNode[] {
  const suggestions = pairChanges(atoms);
  const layers = new Map(
    atoms.map((atom) => [atom, wrappersOf(atom, suggestions, assembly)])
  );
  const build = (list: readonly TextAtom[], depth: number): JsonNode[] => {
    const out: JsonNode[] = [];
    for (let i = 0; i < list.length; ) {
      const wrapper = layers.get(list[i])?.[depth];
      const start = i;
      while (
        i < list.length &&
        layers.get(list[i])?.[depth]?.key === wrapper?.key
      )
        i++;
      const part = list.slice(start, i);
      if (wrapper) out.push(...wrapper.wrap(build(part, depth + 1)));
      else out.push(...joinText(part));
    }
    return out;
  };
  return build(atoms, 0);
}

/** Lines of text, and the blocks between them. */
export function toRuns(atoms: readonly Atom[], assembly: Assembly): Run[] {
  const runs: Run[] = [];
  let line: TextAtom[] = [];
  const flush = () => {
    if (line.length && !isBlank(line))
      runs.push({ inline: assemble(trimEnd(line) as TextAtom[], assembly) });
    line = [];
  };
  for (const atom of atoms) {
    if (atom.kind === 'text') line.push(atom);
    else if (atom.kind === 'block') {
      flush();
      runs.push({ block: atom.node });
    } else
      line.push({
        kind: 'text',
        value: atom.checked ? '☑' : '☐',
        marks: [],
        style: '',
        comments: [],
      });
  }
  flush();
  return runs;
}
