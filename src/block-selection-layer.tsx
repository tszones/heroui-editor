import { useLocale } from '@heroui/react';
import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_EDITOR,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { type RefObject, useCallback, useRef, useState } from 'react';
import { movedMessage, selectionMessage } from './block-announce.ts';
import { type BlockArea, measureAreas } from './block-boxes.ts';
import { BLOCKS_MOVED_TAG } from './block-edit.ts';
import { MARK_BLOCKS_COMMAND, readBlockSelection } from './block-selection.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useLatest } from './use-latest.ts';

const sameAreas = (a: BlockArea[], b: BlockArea[]) =>
  a.length === b.length &&
  a.every(
    (area, index) =>
      area.key === b[index].key &&
      area.top === b[index].top &&
      area.bottom === b[index].bottom &&
      area.left === b[index].left &&
      area.right === b[index].right
  );

/** Marks the selected blocks, and says what is selected and where it went. */
export function useBlockSelectionLayer(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLElement | null>,
  isFrozen: () => boolean
) {
  const frozen = useLatest(isFrozen);
  const [areas, setAreas] = useState<BlockArea[]>([]);
  const [message, setMessage] = useState('');
  const { locale } = useLocale();
  const voice = useLatest([useEditorMessages(), locale] as const);
  /** Blocks an open menu acts on. */
  const target = useRef<readonly NodeKey[] | null>(null);

  const refresh = useCallback(() => {
    if (frozen.current()) return;
    const container = containerRef.current;
    const keys = target.current ?? readBlockSelection(editor);
    const next =
      container && keys.length > 0 ? measureAreas(editor, container, keys) : [];
    setAreas((current) => (sameAreas(current, next) ? current : next));
  }, [containerRef, editor, frozen]);

  const listen = useCallback(() => {
    let spoken = '';
    const resize = new ResizeObserver(refresh);
    return mergeRegister(
      editor.registerUpdateListener(({ tags }) => {
        refresh();
        const next = selectionMessage(editor, ...voice.current);
        if (tags.has(BLOCKS_MOVED_TAG))
          setMessage(movedMessage(editor, ...voice.current));
        else if (next !== spoken) setMessage(next);
        spoken = next;
      }),
      editor.registerCommand(
        MARK_BLOCKS_COMMAND,
        (keys) => {
          target.current = keys;
          refresh();
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),
      editor.registerRootListener((root, previous) => {
        if (previous) resize.unobserve(previous);
        if (root) resize.observe(root);
      }),
      () => resize.disconnect()
    );
  }, [editor, voice, refresh]);

  return {
    listen,
    refresh,
    element: (
      <>
        {areas.map(({ key, top, bottom, left, right }) => (
          <div
            key={key}
            aria-hidden
            data-block-selected
            className="pointer-events-none absolute z-10 rounded-md bg-accent/20 in-data-block-dragging:invisible"
            style={{
              top: top - 2,
              left: left - 4,
              width: right - left + 8,
              height: bottom - top + 4,
            }}
          />
        ))}
        <div aria-live="polite" className="sr-only">
          {message}
        </div>
      </>
    ),
  };
}
