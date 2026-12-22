import {
  $getNearestNodeFromDOMNode,
  $isRootNode,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { type RefObject, useRef, useState } from 'react';
import {
  type HandlePlace,
  handleSize,
  isBesideBlock,
  placeHandle,
} from './block-measure.ts';
import { $isBlockSelection } from './block-selection.ts';
import {
  $blockAt,
  $blockHolder,
  $isBlockContainer,
  $parentBlock,
} from './block-tree.ts';
import { $isImageNode } from './image-query.ts';

export interface BlockHit {
  key: string;
  /** Inside a column, a quote, a section or another list item, or in a row. */
  nested: boolean;
  /** Another image is right before it, so the handle sits on the picture. */
  onPicture?: boolean;
}

export interface HoveredBlock extends BlockHit, HandlePlace {}

/** Px that bring a nested handle from beside an image into its corner. */
const ONTO_PICTURE = { top: 6, start: handleSize.nested + 10 };

type Point = Pick<PointerEvent, 'clientX' | 'clientY'>;

/** Its row starts further left, so the margin is not its own. */
const $isBesideImage = (block: LexicalNode): boolean =>
  $isImageNode(block) && block.isBeside();

/** The innermost block around an element of the document. */
function readBlock(
  editor: LexicalEditor,
  element: Node,
  fromMargin: boolean
): BlockHit | null {
  return editor.getEditorState().read(
    () => {
      let block = $blockAt($getNearestNodeFromDOMNode(element));
      // The margin beside a set of columns belongs to the whole set.
      while (fromMargin && block) {
        const holder = $blockHolder(block);
        if ($isRootNode(holder) || !$isBlockContainer(holder)) break;
        block = $parentBlock(block);
      }
      if (!block) return null;
      return {
        key: block.getKey(),
        nested: !$isRootNode($blockHolder(block)) || $isBesideImage(block),
        onPicture: $isBesideImage(block),
      };
    },
    // `$getNearestNodeFromDOMNode` needs the editor in context.
    { editor }
  );
}

/** Finds blocks under the pointer. Remembers elements until the next edit. */
export function useBlockHit(editor: LexicalEditor) {
  const cache = useRef({
    state: editor.getEditorState(),
    hits: new WeakMap<Node, BlockHit>(),
  });
  const find = (element: Node, fromMargin = false): BlockHit | null => {
    if (fromMargin) return readBlock(editor, element, true);
    const state = editor.getEditorState();
    if (cache.current.state !== state)
      cache.current = { state, hits: new WeakMap() };
    const known = cache.current.hits.get(element);
    if (known) return known;
    const hit = readBlock(editor, element, false);
    if (hit) cache.current.hits.set(element, hit);
    return hit;
  };
  return (target: EventTarget | null, point: Point): BlockHit | null => {
    const root = editor.getRootElement();
    // Menus and toolbars render in portals. Hovering them changes nothing.
    if (!root || !(target instanceof Node) || !root.contains(target))
      return null;
    if (target !== root) return find(target);
    // In the margin, look at the same height inside the text column.
    const box = root.getBoundingClientRect();
    const middle = (box.left + box.right) / 2;
    const start =
      getComputedStyle(root).direction === 'rtl' ? box.right : box.left;
    for (const x of [start + (middle - start) * 0.25, middle]) {
      const inside: Element | null = root.ownerDocument.elementFromPoint(
        x,
        point.clientY
      );
      if (inside && inside !== root && root.contains(inside))
        return find(inside, true);
    }
    return null;
  };
}

/** The block selected last, or where the caret is. */
function focusedElement(editor: LexicalEditor, root: Element): Node | null {
  const { _selection: selection } = editor.getEditorState();
  const selected =
    $isBlockSelection(selection) && editor.getElementByKey(selection.head);
  if (selected) return selected;
  const anchor = root.ownerDocument.getSelection()?.anchorNode;
  return anchor && anchor !== root && root.contains(anchor) ? anchor : null;
}

const sameHover = (a: HoveredBlock | null, b: HoveredBlock) =>
  a?.key === b.key &&
  a.top === b.top &&
  a.start === b.start &&
  a.nested === b.nested;

/** On a picture the handle sits in its corner instead of beside it. */
function placeHover(
  editor: LexicalEditor,
  container: HTMLElement | null,
  hit: BlockHit
): HoveredBlock | null {
  const root = editor.getRootElement();
  const element = editor.getElementByKey(hit.key);
  if (!root || !container || !element) return null;
  const { top, start } = placeHandle(element, root, container, hit.nested);
  if (!hit.onPicture) return { ...hit, top, start };
  const onto = ONTO_PICTURE;
  return { ...hit, top: top + onto.top, start: start + onto.start };
}

export function useBlockHover({
  editor,
  containerRef,
  enabled,
  isBlocked,
  isFrozen,
}: {
  editor: LexicalEditor;
  containerRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  isBlocked: () => boolean;
  /** Blocks are not where they belong yet. */
  isFrozen: () => boolean;
}) {
  const [hover, setHover] = useState<HoveredBlock | null>(null);
  const hitAt = useBlockHit(editor);

  const place = (hit: BlockHit) =>
    placeHover(editor, containerRef.current, hit);
  const show = (hit: BlockHit | null) => {
    const next = hit && place(hit);
    if (next)
      setHover((current) => (sameHover(current, next) ? current : next));
  };
  const onHandlePath = (point: Point) => {
    const element = hover && editor.getElementByKey(hover.key);
    const handle = containerRef.current?.querySelector<HTMLElement>(
      '[data-block-gutter] button'
    );
    return Boolean(element && isBesideBlock(element, handle ?? null, point));
  };

  return {
    hover,
    onPointerMove: (event: PointerEvent) => {
      if (!enabled || isBlocked()) return;
      const { target } = event;
      if (target instanceof Element && target.closest('[data-block-gutter]'))
        return;
      const hit = hitAt(target, event);
      if (hit?.key === hover?.key || !onHandlePath(event)) show(hit);
    },
    onFocus: () => {
      const root = editor.getRootElement();
      if (!enabled || isBlocked() || !root) return;
      const element = focusedElement(editor, root);
      if (element) {
        show(readBlock(editor, element, false));
        return;
      }
      // The caret follows the focus. Until then a block under the finger stays.
      const first = root.firstElementChild;
      const hit = first && readBlock(editor, first, false);
      setHover((current) => current ?? (hit && place(hit)));
    },
    refresh: () => {
      if (isFrozen()) return;
      setHover((current) => {
        const element = current && editor.getElementByKey(current.key);
        // The block may have moved into a column, or out of one.
        const hit = element && readBlock(editor, element, false);
        const next = hit && place(hit);
        return current && next && sameHover(current, next) ? current : next;
      });
    },
    onPointerLeave: () => {
      const container = containerRef.current;
      if (
        !isBlocked() &&
        !container?.contains(container.ownerDocument.activeElement)
      )
        setHover(null);
    },
  };
}
