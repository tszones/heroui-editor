import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_EDITOR,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { type RefObject, useCallback, useRef, useState } from 'react';
import { type BlockArea, measureAreas } from './block-boxes.ts';
import { getBlockSelection, MARK_BLOCKS_COMMAND } from './block-selection.ts';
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

/** Marks the selected blocks. */
export function useBlockSelectionLayer(
  editor: LexicalEditor,
  containerRef: RefObject<HTMLElement | null>,
  isFrozen: () => boolean
) {
  const frozen = useLatest(isFrozen);
  const [areas, setAreas] = useState<BlockArea[]>([]);
  /** Blocks an open menu acts on. */
  const target = useRef<readonly NodeKey[] | null>(null);

  const refresh = useCallback(() => {
    if (frozen.current()) return;
    const container = containerRef.current;
    const keys = target.current ?? getBlockSelection(editor);
    const next =
      container && keys.length > 0 ? measureAreas(editor, container, keys) : [];
    setAreas((current) => (sameAreas(current, next) ? current : next));
  }, [containerRef, editor, frozen]);

  const listen = useCallback(() => {
    const resize = new ResizeObserver(refresh);
    return mergeRegister(
      editor.registerUpdateListener(refresh),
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
  }, [editor, refresh]);

  return {
    listen,
    refresh,
    element: areas.map(({ key, top, bottom, left, right }) => (
      <div
        key={key}
        aria-hidden
        data-block-selected
        className="pointer-events-none absolute z-10 rounded-md bg-accent/20 forced-colors:border-2 forced-colors:border-[Highlight] in-data-block-dragging:invisible"
        style={{
          top: top - 2,
          left: left - 4,
          width: right - left + 8,
          height: bottom - top + 4,
        }}
      />
    )),
  };
}
