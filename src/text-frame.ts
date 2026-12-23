import { mergeRegister } from '@lexical/utils';
import {
  $getNodeByKey,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $caretIn } from './block-caret.ts';
import { stepPast } from './focus-step.ts';

/** The box around the text that scrolls. */
const frameOf = (editor: LexicalEditor) =>
  editor.getRootElement()?.closest<HTMLElement>('[data-editor-scroll]') ?? null;

const left = new WeakMap<LexicalEditor, NodeKey>();

/**
 * Steps out of the text without going anywhere else on the page: the box
 * around it takes the focus. Enter goes back to the block, Tab goes on.
 */
export function leaveText(editor: LexicalEditor, block?: NodeKey): void {
  const frame = frameOf(editor);
  if (!frame) {
    editor.blur();
    return;
  }
  if (block) left.set(editor, block);
  frame.focus({ preventScroll: true });
}

function returnToText(editor: LexicalEditor): void {
  const key = left.get(editor);
  editor.update(() => {
    const block = key ? $getNodeByKey(key) : null;
    if ($isElementNode(block) || $isDecoratorNode(block))
      $caretIn(block, 'end');
    else $getRoot().selectEnd();
  });
  editor.focus();
}

/**
 * Names the box while it has the focus. A document that only can be read also
 * gets a stop here, once there is more of it than fits.
 */
export function registerTextFrame(
  editor: LexicalEditor,
  onLeave: () => void
): () => void {
  let stop = () => {};
  const watch = () => {
    stop();
    const root = editor.getRootElement();
    const frame = frameOf(editor);
    if (!root || !frame) return;
    const events = new AbortController();
    const { signal } = events;
    const name = () => {
      const isEditable = editor.isEditable();
      const scrolls = frame.scrollHeight > frame.clientHeight + 1;
      const isStop = !isEditable && scrolls;
      const isNamed = isStop || frame.ownerDocument.activeElement === frame;
      frame.tabIndex = isStop ? 0 : -1;
      if (isNamed) {
        frame.setAttribute('role', 'group');
        frame.setAttribute('aria-label', root.getAttribute('aria-label') ?? '');
      } else {
        frame.removeAttribute('role');
        frame.removeAttribute('aria-label');
      }
    };
    // Only a browser knows by itself that text to write in is a stop.
    if (editor.isEditable()) root.tabIndex = 0;
    else root.removeAttribute('tabindex');
    const sizes = new ResizeObserver(name);
    sizes.observe(frame);
    sizes.observe(root);
    name();
    frame.addEventListener(
      'focus',
      () => {
        name();
        if (editor.isEditable()) onLeave();
      },
      { signal }
    );
    frame.addEventListener('blur', () => queueMicrotask(name), { signal });
    frame.addEventListener(
      'keydown',
      (event) => {
        if (event.target !== frame || !editor.isEditable()) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          returnToText(editor);
        } else if (event.key === 'Tab' && !event.shiftKey)
          stepPast(frame, false);
      },
      { signal }
    );
    stop = () => {
      events.abort();
      sizes.disconnect();
    };
  };
  return mergeRegister(
    editor.registerRootListener(watch),
    editor.registerEditableListener(watch),
    () => stop()
  );
}
