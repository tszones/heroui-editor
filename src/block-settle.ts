import type { LexicalEditor, NodeKey } from 'lexical';
import { $allBlocks } from './block-around.ts';
import type { Point } from './block-drag-gesture.ts';
import { blockElements } from './block-ghost.ts';

const DURATION = 180;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

type Places = Map<NodeKey, Point>;

/** Where the blocks on the screen are, and those just outside it. */
export function readPlaces(
  editor: LexicalEditor,
  container: HTMLElement
): Places {
  const places: Places = new Map();
  const { top, bottom } = container.getBoundingClientRect();
  const reach = Math.min(bottom - top, window.innerHeight);
  const [from, to] = [Math.max(top, 0) - reach, top + 2 * reach];
  const keys = editor
    .getEditorState()
    .read(() => $allBlocks(true).map((block) => block.getKey()));
  for (const key of keys) {
    const box = editor.getElementByKey(key)?.getBoundingClientRect();
    if (box && box.bottom > from && box.top < Math.max(to, window.innerHeight))
      places.set(key, { x: box.left, y: box.top });
  }
  return places;
}

/**
 * Lets the blocks glide from where they were to where they are now. The
 * document has its final shape from the first frame on, so nothing flashes.
 */
export async function settleBlocks(
  editor: LexicalEditor,
  before: Places
): Promise<void> {
  const root = editor.getRootElement();
  const moved = new Map<Element, Point>();
  for (const [key, from] of before) {
    const element = editor.getElementByKey(key);
    if (!element) continue;
    const box = element.getBoundingClientRect();
    moved.set(element, { x: from.x - box.left, y: from.y - box.top });
  }
  const around = (element: Element): Point => {
    for (
      let parent = element.parentElement;
      parent && parent !== root;
      parent = parent.parentElement
    ) {
      const by = moved.get(parent);
      if (by) return by;
    }
    return { x: 0, y: 0 };
  };
  const animations = [...moved].flatMap(([element, by]) => {
    // A block inside another one moves along with it.
    const outer = around(element);
    const [x, y] = [by.x - outer.x, by.y - outer.y];
    if (Math.abs(x) < 1 && Math.abs(y) < 1) return [];
    return [
      element.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        { duration: DURATION, easing: EASING }
      ),
    ];
  });
  await Promise.allSettled(animations.map(({ finished }) => finished));
}

/** Fades blocks while they are on their way. Returns how to undo that. */
export function fadeBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): () => void {
  const animations = blockElements(editor, keys)
    .flat()
    .map((element) =>
      element.animate([{ opacity: 0.4 }], { duration: 1, fill: 'forwards' })
    );
  return () => {
    for (const animation of animations) animation.cancel();
  };
}
