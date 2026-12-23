import type { SerializedEditorState } from 'lexical';
import type { BuilderBlockId } from './builder-blocks.ts';

type SavedNode = { type: string; [key: string]: unknown };

/** What `BlockEditor` can show without any block. */
const textTypes = [
  'root',
  'paragraph',
  'heading',
  'quote',
  'text',
  'tab',
  'linebreak',
  'link',
  'autolink',
];

const blockTypes: Partial<Record<BuilderBlockId, readonly string[]>> = {
  lists: ['list', 'listitem'],
  checkLists: ['list', 'listitem'],
  codeBlocks: ['code', 'code-highlight'],
  tables: ['table', 'tablerow', 'tablecell'],
  images: ['image'],
  dividers: ['horizontalrule'],
};

const inlineTypes = new Set([
  'text',
  'tab',
  'linebreak',
  'link',
  'autolink',
  'code-highlight',
  'ruby',
  'heroui-comment-mark',
  'heroui-suggestion-mark',
]);

const childrenOf = (node: SavedNode) =>
  Array.isArray(node.children) ? (node.children as SavedNode[]) : [];

const isInline = (node: SavedNode) =>
  inlineTypes.has(node.type) ||
  node.inline === true ||
  ('mode' in node && typeof node.text === 'string');

/** The words of a node that has no text inside, such as an equation. */
function wordsOf(node: SavedNode): string {
  for (const key of ['text', 'equation', 'altText', 'url', 'title'])
    if (typeof node[key] === 'string' && node[key]) return node[key];
  return '';
}

const text = (words: string, format: unknown = 0) => ({
  type: 'text',
  version: 1,
  text: words,
  format,
  style: '',
  mode: 'normal',
  detail: 0,
});

const paragraph = (children: unknown[]) => ({
  type: 'paragraph',
  version: 1,
  format: '',
  indent: 0,
  direction: null,
  children,
});

function fitInline(node: SavedNode, known: ReadonlySet<string>): unknown[] {
  const children = () =>
    childrenOf(node).flatMap((child) => fitInline(child, known));
  if (known.has(node.type))
    return [
      Array.isArray(node.children) ? { ...node, children: children() } : node,
    ];
  if (Array.isArray(node.children)) return children();
  const words = wordsOf(node);
  return words ? [text(words, node.format)] : [];
}

/** Text of a row stays on one line. */
function fitRow(row: SavedNode, known: ReadonlySet<string>): unknown {
  const cells = childrenOf(row).map((cell) =>
    childrenOf(cell).flatMap((block) =>
      childrenOf(block).flatMap((child) => fitInline(child, known))
    )
  );
  return paragraph(
    cells.flatMap((cell, index) => (index > 0 ? [text(' | '), ...cell] : cell))
  );
}

function fitBlock(node: SavedNode, known: ReadonlySet<string>): unknown[] {
  if (known.has(node.type)) {
    if (!Array.isArray(node.children)) return [node];
    const children = childrenOf(node).flatMap((child) =>
      isInline(child) ? fitInline(child, known) : fitBlock(child, known)
    );
    return [{ ...node, children }];
  }
  if (node.type === 'tablerow') return [fitRow(node, known)];
  const children = childrenOf(node);
  if (children.length === 0) {
    const words = wordsOf(node);
    return words ? [paragraph([text(words)])] : [];
  }
  // Text next to blocks, as in a list item with a list inside.
  const blocks: unknown[] = [];
  let line: unknown[] = [];
  const endLine = () => {
    if (line.length > 0) blocks.push(paragraph(line));
    line = [];
  };
  for (const child of children) {
    if (isInline(child)) line.push(...fitInline(child, known));
    else {
      endLine();
      blocks.push(...fitBlock(child, known));
    }
  }
  endLine();
  return blocks;
}

function fit(
  state: SerializedEditorState,
  types: readonly string[]
): SerializedEditorState {
  const [root] = fitBlock({ ...state.root }, new Set(types));
  return { ...state, root: root as SerializedEditorState['root'] };
}

/** For `Editor` without the extended nodes: their text stays. */
export const baseSchemaState = (state: SerializedEditorState) =>
  fit(state, [...textTypes, ...Object.values(blockTypes).flat()]);

/** For `BlockEditor`: what no chosen block can show stays as text. */
export const chosenBlocksState = (
  state: SerializedEditorState,
  blocks: readonly BuilderBlockId[]
) =>
  fit(state, [...textTypes, ...blocks.flatMap((id) => blockTypes[id] ?? [])]);
