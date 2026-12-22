import type { LexicalEditor, NodeKey } from 'lexical';
import type { Point } from './block-drag-gesture.ts';
import { $blocksByKey, $nestingItems } from './block-tree.ts';
import { isMotionReduced } from './motion.ts';

/** Blocks shown under the pointer. The rest is a number. */
const SHOWN = 3;
/** Px from the pointer, so the place below it stays in view. */
const HELD = { x: 14, y: 12 };
/** Px a picture takes in the ghost at most. */
const PICTURE = { width: 200, height: 96 };
/** Ms the ghost takes to close most of the distance to the pointer. */
const LAG = 40;

const wrapperClass =
  'pointer-events-none fixed left-0 top-0 z-40 select-none text-foreground';
const cardClass =
  'max-h-28 w-max max-w-72 overflow-hidden rounded-lg border border-separator bg-overlay shadow-overlay';
const cutClass =
  '[mask-image:linear-gradient(to_bottom,black_60%,transparent)]';
const countClass =
  'absolute -end-2 -top-2 min-w-5 rounded-full bg-accent px-1.5 text-center text-xs font-medium leading-5 text-accent-foreground tabular-nums';

/** The elements of each block, with what is nested under a list item. */
export function blockElements(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): HTMLElement[][] {
  return editor.getEditorState().read(() =>
    $blocksByKey(keys).map((block) =>
      [block, ...$nestingItems(block)].flatMap((node) => {
        const element = editor.getElementByKey(node.getKey());
        return element ? [element] : [];
      })
    )
  );
}

/** A picture as large as fits in the card, without its place in the text. */
function copyPicture(picture: HTMLImageElement): HTMLElement {
  const { width, height } = picture.getBoundingClientRect();
  const scale = Math.min(1, PICTURE.width / width, PICTURE.height / height);
  const copy = picture.cloneNode() as HTMLImageElement;
  copy.className = 'rounded';
  copy.style.width = `${width * scale}px`;
  copy.style.height = `${height * scale}px`;
  return copy;
}

function copyOf(element: HTMLElement): HTMLElement {
  const picture = element.querySelector<HTMLImageElement>(
    ':scope > [data-image-frame] img'
  );
  if (picture) return copyPicture(picture);
  const copy = element.cloneNode(true) as HTMLElement;
  for (const part of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    part.removeAttribute('id');
    part.removeAttribute('data-editor-checklist-overlay');
  }
  // Frames would load again, and the controls of an image belong to it.
  for (const part of copy.querySelectorAll(
    'iframe, video, audio, [data-image-handle], [data-image-ring]'
  ))
    part.remove();
  return copy;
}

/** Copies blocks as they look in the document. Items keep their markers. */
function copyBlocks(blocks: HTMLElement[][]): HTMLElement[] {
  return blocks.map((elements) => {
    const [first] = elements;
    const list = first?.tagName === 'LI' ? first.parentElement : null;
    const holder = (list ?? document.createElement('div')).cloneNode(
      false
    ) as HTMLElement;
    if (list && first instanceof HTMLLIElement)
      holder.setAttribute('start', String(first.value || 1));
    for (const element of elements) holder.appendChild(copyOf(element));
    return holder;
  });
}

export interface BlockGhost {
  moveTo: (pointer: Point) => void;
  /** Where the blocks in the ghost are on the screen, or the ghost itself. */
  places: () => DOMRect[];
  remove: () => void;
}

/** A copy of the dragged blocks that follows the pointer. */
export function createBlockGhost(
  editor: LexicalEditor,
  container: HTMLElement,
  keys: NodeKey[],
  press: Point
): BlockGhost {
  const blocks = blockElements(editor, keys);
  const root = editor.getRootElement();
  const [box] = blocks.flat().map((element) => element.getBoundingClientRect());
  const wrapper = document.createElement('div');
  wrapper.className = wrapperClass;
  wrapper.inert = true;
  wrapper.setAttribute('aria-hidden', 'true');
  wrapper.dataset.blockGhost = '';
  const card = document.createElement('div');
  card.className = cardClass;
  const content = document.createElement('div');
  content.className = root?.className ?? '';
  Object.assign(content.style, { minHeight: '0', padding: '6px 10px' });
  const copies = copyBlocks(blocks.slice(0, SHOWN));
  for (const copy of copies) content.appendChild(copy);
  card.appendChild(content);
  wrapper.appendChild(card);
  if (blocks.length > 1) {
    const count = document.createElement('div');
    count.className = countClass;
    count.textContent = String(blocks.length);
    wrapper.appendChild(count);
  }
  container.appendChild(wrapper);

  if (card.scrollHeight > card.clientHeight) content.classList.add(cutClass);

  // Something around the editor can move what `fixed` starts from.
  const origin = wrapper.getBoundingClientRect();
  const held = ({ x, y }: Point): Point => ({ x: x + HELD.x, y: y + HELD.y });
  // Picked up from where the block is.
  let at =
    isMotionReduced() || !box ? held(press) : { x: box.left, y: box.top };
  let goal = held(press);
  let frame = 0;
  let last = 0;
  const draw = () => {
    const [x, y] = [at.x - origin.left, at.y - origin.top];
    wrapper.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const step = (time: number) => {
    const share = 1 - Math.exp(-Math.min(50, time - last) / LAG);
    last = time;
    const [x, y] = [goal.x - at.x, goal.y - at.y];
    const isThere = Math.hypot(x, y) < 0.5;
    at = isThere ? goal : { x: at.x + x * share, y: at.y + y * share };
    draw();
    frame = isThere ? 0 : requestAnimationFrame(step);
  };
  draw();
  return {
    moveTo(pointer) {
      goal = held(pointer);
      if (isMotionReduced()) {
        at = goal;
        draw();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    },
    places: () => copies.map((copy) => copy.getBoundingClientRect()),
    remove() {
      cancelAnimationFrame(frame);
      wrapper.remove();
    },
  };
}
