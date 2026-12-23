import {
  $getNearestNodeFromDOMNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $setSelection,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

/** The space between two blocks: the caret can go to either of them. */
const NEAR = 24;

const away = (at: number, from: number, to: number) =>
  Math.max(from - at, at - to, 0);

/** Everything in a block that holds text itself, such as cells of a table. */
function $linesIn(node: LexicalNode): ElementNode[] {
  if (!$isElementNode(node) || node.isInline()) return [];
  const inner = node.getChildren().flatMap($linesIn);
  return inner.length > 0 ? inner : [node];
}

interface Line {
  node: ElementNode;
  element: HTMLElement;
  box: DOMRect;
  down: number;
  across: number;
}

/** The text closest to a place on the page, first by height. */
function $closestLine(editor: LexicalEditor, x: number, y: number) {
  const boxOf = (node: LexicalNode) => {
    const element = editor.getElementByKey(node.getKey());
    const box = element?.getBoundingClientRect();
    // The text of a closed section has no size.
    return element && box?.height ? { element, box } : null;
  };
  const blocks = $getRoot()
    .getChildren()
    .flatMap((node) => {
      const box = boxOf(node)?.box;
      return box ? [{ node, down: away(y, box.top, box.bottom) }] : [];
    })
    .sort((one, other) => one.down - other.down);
  for (const block of blocks) {
    const [line] = $linesIn(block.node)
      .flatMap((node): Line[] => {
        const found = boxOf(node);
        if (!found) return [];
        const { box } = found;
        const down = away(y, box.top, box.bottom);
        return [{ node, ...found, down, across: away(x, box.left, box.right) }];
      })
      .sort((one, other) => one.down - other.down || one.across - other.across);
    if (line) return line;
  }
  return null;
}

/** Where the browser puts the caret for a place inside a line of text. */
function caretAt(page: Document, x: number, y: number) {
  if ('caretPositionFromPoint' in page) {
    const place = page.caretPositionFromPoint(x, y);
    return place && { node: place.offsetNode, offset: place.offset };
  }
  const range = (page as Document).caretRangeFromPoint?.(x, y);
  return range && { node: range.startContainer, offset: range.startOffset };
}

const isTextOf = (root: HTMLElement, node: Node) =>
  node !== root && root.contains(node);

/**
 * Beside a table, a card, a chart or a callout the browser looks for text that
 * reaches this far, and finds some at the other end of the page.
 */
function returnToLine(
  editor: LexicalEditor,
  root: HTMLElement,
  at: MouseEvent
) {
  const selection = root.ownerDocument.getSelection();
  if (!selection) return;
  // In the margin around the text the browser takes the focus away.
  // With a whole block selected, or after it, there is no caret to start from.
  const { anchorNode } = selection;
  const isLost =
    at.target !== root || !anchorNode || !isTextOf(root, anchorNode);
  if (isLost) {
    root.focus({ preventScroll: true });
    // Lexical ignores a caret in the page for as long as a block is selected.
    editor.update(
      () => {
        if (!$isRangeSelection($getSelection())) $setSelection(null);
      },
      { discrete: true }
    );
  }
  if (!isLost && !selection.isCollapsed) return;
  const { clientX: x, clientY: y } = at;
  const line = editor.read(() => $closestLine(editor, x, y));
  if (!line) return;
  const { node, element, box } = line;
  if (!isLost && element.contains(anchorNode)) return;
  const inside = anchorNode instanceof Element ? anchorNode : null;
  const chosen = (inside ?? anchorNode?.parentElement)?.getBoundingClientRect();
  if (
    chosen &&
    !isLost &&
    away(y, chosen.top, chosen.bottom) < NEAR + line.down
  )
    return;
  const place = caretAt(
    root.ownerDocument,
    Math.min(Math.max(x, box.left + 1), box.right - 1),
    Math.min(Math.max(y, box.top + 1), box.bottom - 1)
  );
  if (place && element.contains(place.node))
    return selection.collapse(place.node, place.offset);
  editor.update(() => {
    if (x < box.left) node.selectStart();
    else node.selectEnd();
  });
}

/** The box of a block's handle fills the margin, its button does not. */
const isBeside = (root: HTMLElement, target: Node) =>
  target.contains(root) ||
  (target instanceof Element && target.matches('[data-block-gutter]'));

/** Three clicks above a block with controls end in them, and select nothing. */
function selectLine(editor: LexicalEditor, target: Node) {
  editor.update(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection) && !selection.isCollapsed()) return;
    const line = $getNearestNodeFromDOMNode(target);
    const block = $isElementNode(line) ? line : line?.getParent();
    if (block && !block.isInline() && $linesIn(block)[0]?.is(block))
      block.select(0, block.getChildrenSize());
  });
}

/** Keeps the caret where people click, also where there is no text. */
export function registerClickBeside(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const host = root.closest<HTMLElement>('[data-editor-scroll]') ?? root;
    const onClick = (event: MouseEvent) => {
      if (event.button || event.shiftKey || event.defaultPrevented) return;
      if (!editor.isEditable()) return;
      const { detail, target } = event;
      if (!(target instanceof Node)) return;
      if (detail === 1 && isBeside(root, target))
        returnToLine(editor, root, event);
      if (detail === 3 && root.contains(target)) selectLine(editor, target);
    };
    host.addEventListener('click', onClick);
    return () => host.removeEventListener('click', onClick);
  });
}
