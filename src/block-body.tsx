import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { type NodeKey, setDOMUnmanaged } from 'lexical';
import { useCallback } from 'react';
import { contentClass } from './block-data.ts';
import { TextStop } from './block-fields.tsx';
import { bodyOf, frameOf } from './block-node-dom.ts';
import type { BlockDefinition } from './define-block.ts';
import { useBlockPlace } from './use-block-place.ts';
import { useLocalizedText } from './use-localized-text.ts';

/** Moving an element drops the caret in it, so put it back where it was. */
function moveWithCaret(body: HTMLElement, target: Element): void {
  const selection = document.getSelection();
  const caret =
    selection?.anchorNode && body.contains(selection.anchorNode)
      ? {
          anchor: selection.anchorNode,
          anchorOffset: selection.anchorOffset,
          focus: selection.focusNode ?? selection.anchorNode,
          focusOffset: selection.focusOffset,
        }
      : null;
  target.appendChild(body);
  if (caret)
    selection?.setBaseAndExtent(
      caret.anchor,
      caret.anchorOffset,
      caret.focus,
      caret.focusOffset
    );
}

/**
 * Everything the view draws beside the text is out of reach for the caret. The
 * elements around the text stay editable, so a selection can run through them.
 */
function closeSurroundings(frame: Element, slot: Element): void {
  let inside = slot;
  while (inside !== frame && inside.parentElement) {
    const parent = inside.parentElement;
    for (const child of parent.children) {
      if (child === inside || !(child instanceof HTMLElement)) continue;
      if (child.contentEditable === 'false') continue;
      child.contentEditable = 'false';
      setDOMUnmanaged(child, { captureSelection: true });
    }
    inside = parent;
  }
}

/** The writer's text, at the place where a view puts its `children`. */
export function BlockBody({
  host,
  blockKey,
  definition,
  data,
}: {
  host: Element;
  blockKey: NodeKey;
  definition: BlockDefinition;
  data: object;
}) {
  const text = useLocalizedText();
  const hint = text(definition.placeholder ?? '');
  const titleHint = text(definition.title ?? '');
  const [editor] = useLexicalComposerContext();
  const { parentData } = useBlockPlace(editor, blockKey);
  const className = contentClass(definition, data, parentData) ?? '';
  const paint = useCallback(() => {
    const body = bodyOf(host);
    if (body) body.className = className;
  }, [host, className]);
  const attach = useCallback(
    (slot: HTMLDivElement | null) => {
      const [body, frame] = [bodyOf(host), frameOf(host)];
      if (!slot || !body || !frame) return;
      if (hint) {
        body.dataset.placeholder = '';
        body.style.setProperty('--block-placeholder', JSON.stringify(hint));
      }
      if (titleHint) {
        body.dataset.title = '';
        body.style.setProperty('--block-title', JSON.stringify(titleHint));
      }
      moveWithCaret(body, slot);
      closeSurroundings(frame, slot);
      const watcher = new MutationObserver(() =>
        closeSurroundings(frame, slot)
      );
      watcher.observe(frame, { childList: true, subtree: true });
      return () => {
        watcher.disconnect();
        moveWithCaret(body, host);
      };
    },
    [host, hint, titleHint]
  );
  return (
    <div ref={paint} className="contents">
      <div ref={attach} className="contents">
        <TextStop blockKey={blockKey} />
      </div>
    </div>
  );
}
