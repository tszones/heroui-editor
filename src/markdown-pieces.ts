import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type MultilineElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import {
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  type EditorState,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import { protectLiterals } from './markdown-literals.ts';
import { readReferences } from './markdown-references.ts';
import { $sanitizeLinks } from './sanitize-links.ts';

/** The lines `from` up to `to` of a file, and what their blocks are written as. */
export interface Piece {
  from: number;
  to: number;
  texts: string[];
  /** Lines in between that belong to no block, such as `[label]: address`. */
  asides: number[];
}

const emptyDocument = JSON.stringify({
  root: { type: 'root', version: 1, children: [] },
});

/** Each block at the top of a document, as `exportMarkdown` writes it. */
export function writeBlocks(
  editor: LexicalEditor,
  state: EditorState,
  rules: readonly Transformer[]
): string[] {
  const literals = protectLiterals(state.toJSON());
  const texts: string[] = [];
  const blockRules = [
    ...rules.filter((rule) => rule.type === 'multiline-element'),
    ...rules.filter((rule) => rule.type === 'element'),
  ];
  // The writer asks this rule first, so it sees every block on its own.
  const recorder: MultilineElementTransformer = {
    type: 'multiline-element',
    dependencies: [],
    regExpStart: /(?!)/,
    replace: () => false,
    export(node, traverse, selection, blocks) {
      if (node.getParent() !== $getRoot()) return null;
      let text: string | null | undefined = null;
      for (const rule of blockRules) {
        text = rule.export?.(node, traverse, selection, blocks);
        if (text != null) break;
      }
      if (text == null && $isElementNode(node)) text = traverse(node);
      if (text == null && $isDecoratorNode(node)) text = node.getTextContent();
      texts.push(text ?? '');
      return text ?? '';
    },
  };
  (literals ? editor.parseEditorState(literals.json) : state).read(
    () => $convertToMarkdownString([recorder, ...rules]),
    { editor }
  );
  if (!literals) return texts;
  // A mark at the end of a line is written with the line break after it.
  return texts.map((text) => literals.restore(`${text}\n`).slice(0, -1));
}

type Range = [from: number, to: number];

/** Notes which lines each block at the top is read from. */
function lineKeeper() {
  const ranges = new Map<NodeKey, Range>();
  let previous = 0;
  const $note = (root: ElementNode, line: number) => {
    let node: LexicalNode | null = root.getLastChild();
    if (node && ranges.has(node.getKey()) && line > previous) {
      // No new block: the line went into the last one, over any empty lines.
      let owner: LexicalNode | null = node;
      while (owner?.getTextContent().trim() === '' && $isParagraphNode(owner))
        owner = owner.getPreviousSibling();
      const range = owner && ranges.get(owner.getKey());
      if (range) range[1] = line;
    }
    for (; node && !ranges.has(node.getKey()); node = node.getPreviousSibling())
      ranges.set(node.getKey(), [previous, line]);
    previous = line;
  };
  // Lexical asks the first rule at every line that no block has taken.
  const rule: MultilineElementTransformer = {
    type: 'multiline-element',
    dependencies: [],
    regExpStart: /^/,
    replace: () => false,
    handleImportAfterStartMatch({ rootNode, startLineIndex }) {
      $note(rootNode, startLineIndex);
      return null;
    },
  };
  return { ranges, rule, $note };
}

function noteAsides(pieces: Piece[], read: readonly number[]): void {
  const known = new Set(read);
  for (const { from, to, asides } of pieces)
    for (let line = from; line < to; line++)
      if (!known.has(line)) asides.push(line);
}

export interface PieceRules {
  read: readonly Transformer[];
  write: readonly Transformer[];
}

/** Reads a file into blocks without touching the document of the editor. */
export function readPieces(
  editor: LexicalEditor,
  source: string,
  rules: PieceRules
): Piece[] {
  const inlined = readReferences(source);
  const text = inlined?.text ?? source;
  const lines = source.split('\n');
  const places: Range[] = [];
  const state = editor.parseEditorState(emptyDocument, () => {
    const { ranges, rule, $note } = lineKeeper();
    $convertFromMarkdownString(text, [
      rule,
      ...rules.read.filter(
        (known) =>
          !('dependencies' in known) || editor.hasNodes(known.dependencies)
      ),
    ]);
    $sanitizeLinks();
    const root = $getRoot();
    $note(root, text.split('\n').length);
    for (const key of root.getChildrenKeys())
      places.push(ranges.get(key) ?? [0, 0]);
  });
  const pieces: Piece[] = [];
  for (const [index, written] of writeBlocks(
    editor,
    state,
    rules.write
  ).entries()) {
    if (!written.trim()) continue;
    const [start, end] = places[index];
    const from = inlined ? inlined.from[start] : start;
    let to = (inlined ? inlined.from[end - 1] : end - 1) + 1;
    while (to > from + 1 && !lines[to - 1].trim()) to--;
    const last = pieces.at(-1);
    if (last && from < last.to) {
      last.to = Math.max(last.to, to);
      last.texts.push(written);
    } else pieces.push({ from, to, texts: [written], asides: [] });
  }
  if (inlined) noteAsides(pieces, inlined.from);
  return pieces;
}
