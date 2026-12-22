/**
 * Which way a block reads. The editor and the reader share these rules, so a
 * saved document looks the same in both.
 */
export type TextDirection = 'ltr' | 'rtl';

/** How a block finds its direction. */
export type DirectionKind =
  /** Text: its own letters decide. */
  | 'text'
  /** Tables and columns: a direction once chosen stays, or they would flip while typing. */
  | 'grid'
  /** Rows, cells and lanes: they follow the block around them. */
  | 'inside'
  /** Code, images: not a matter of language. */
  | 'none';

/** Reads and changes one kind of document tree: Lexical nodes or saved JSON. */
export type DirectionTree<Node> = {
  kind(node: Node): DirectionKind;
  /** The blocks inside, empty for a block that holds only text. */
  blocks(node: Node): Node[];
  /** Every piece of text in order, until `visit` returns true. */
  someText(node: Node, visit: (text: string) => boolean): boolean;
  direction(node: Node): TextDirection | null;
  setDirection(node: Node, direction: TextDirection | null): void;
};

/** A menu query such as `/table`. Its letters are not the reader's text. */
const query = /^\/[^\s/]*$/;
const letter = /\p{L}/u;
const rtl =
  /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;

/** The direction of the first letter; null for digits, signs and spaces. */
export function textDirection(text: string): TextDirection | null {
  const first = query.test(text) ? undefined : letter.exec(text)?.[0];
  if (first === undefined) return null;
  return rtl.test(first) ? 'rtl' : 'ltr';
}

/**
 * The first letter decides. In a right-to-left document one right-to-left
 * letter is enough: a sentence there may well start with a product name.
 */
function letters<Node>(
  tree: DirectionTree<Node>,
  node: Node,
  base: TextDirection
): TextDirection | null {
  let found: TextDirection | null = null;
  tree.someText(node, (text) => {
    if (base === 'rtl' && rtl.test(text) && !query.test(text)) found = 'rtl';
    else found ??= textDirection(text);
    return found !== null && (base === 'ltr' || found === 'rtl');
  });
  return found;
}

/** What most cells or lanes read like. */
function majority<Node>(
  tree: DirectionTree<Node>,
  node: Node,
  base: TextDirection
): TextDirection | null {
  let sum = 0;
  let any = false;
  const count = (parent: Node) => {
    for (const child of tree.blocks(parent)) {
      if (tree.kind(child) === 'inside') {
        count(child);
        continue;
      }
      const own = letters(tree, child, base);
      if (own) any = true;
      if (own) sum += own === 'rtl' ? 1 : -1;
    }
  };
  count(node);
  if (!any) return null;
  if (sum === 0) return base;
  return sum > 0 ? 'rtl' : 'ltr';
}

/**
 * Gives a block and the blocks inside it the direction of their text, and
 * returns it. A block without letters keeps its direction, or else follows
 * the block before it. Left-to-right documents stay as they are.
 */
export function settleDirection<Node>(
  tree: DirectionTree<Node>,
  node: Node,
  around: TextDirection,
  before: TextDirection | null
): TextDirection | null {
  const kind = tree.kind(node);
  if (kind === 'none') return null;
  const own = tree.direction(node);
  let wanted: TextDirection;
  if (kind === 'inside') wanted = own ?? around;
  else if (kind === 'text')
    wanted = letters(tree, node, around) ?? own ?? before ?? around;
  else wanted = own ?? majority(tree, node, around) ?? before ?? around;

  const inner = tree.blocks(node);
  // Written out, because `dir="auto"` reads an empty line in a cell as LTR.
  const explicit = wanted === 'rtl' && (kind === 'grid' || inner.length > 0);
  if ((own ?? around) !== wanted || (explicit && own === null))
    tree.setDirection(node, wanted === around && !explicit ? null : wanted);

  let last: TextDirection | null = null;
  for (const child of inner)
    last = settleDirection(tree, child, wanted, last) ?? last;
  return wanted;
}
