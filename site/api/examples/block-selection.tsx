import {
  type BlockDragEvents,
  bindBlockMarquee,
  clearBlockSelection,
  type DropPlace,
  dropBlocks,
  isActionMenu,
  MARK_BLOCKS_COMMAND,
  measureAreas,
  moveBlock,
  moveBlockBy,
  readBlockSelection,
  registerBlockSelection,
  searchBlockMenu,
  selectBlocks,
  trackBlockDrag,
  useBlockMenu,
} from 'heroui-editor';
import type { NodeKey } from 'heroui-editor/runtime';
import type { RefObject } from 'react';
import { editor, key, keys, show } from './your-app.ts';

export function selection(neighbor: NodeKey) {
  // #region selectBlocks
  selectBlocks(editor, [key]);
  // #endregion
  // #region readBlockSelection
  const count = readBlockSelection(editor).length;
  // #endregion
  // #region clearBlockSelection
  clearBlockSelection(editor);
  // #endregion
  // #region moveBlockBy
  moveBlockBy(editor, key, 'down');
  // #endregion
  // #region moveBlock DropEdge
  moveBlock(editor, key, neighbor, 'before');
  // #endregion
  // #region dropBlocks DropPlace
  const beside: DropPlace = { target: neighbor, side: 'end' };
  dropBlocks(editor, keys, beside);
  // #endregion
  // #region registerBlockSelection
  const stop = registerBlockSelection(editor);
  // #endregion
  // #region MARK_BLOCKS_COMMAND
  editor.dispatchCommand(MARK_BLOCKS_COMMAND, [key]);
  // #endregion
  return { count, stop };
}

// #region useBlockMenu BlockMenuState BlockAction BlockActionMenu BlockMenuEntry
export function BlockMenu() {
  const { menu, run } = useBlockMenu({ keys }, () => show('image dialog'));
  return menu.flat().map((entry) =>
    isActionMenu(entry) ? null : (
      <button key={entry.id} type="button" onClick={() => run(entry.id)}>
        {entry.label}
      </button>
    )
  );
}
// #endregion

// #region isActionMenu
export function TurnInto() {
  const { menu, run } = useBlockMenu({ keys }, () => show('image dialog'));
  const turn = menu.flat().filter(isActionMenu)[0];
  return turn?.sections.map(({ actions }) =>
    actions.map(({ id, label }) => (
      <button key={id} type="button" onClick={() => run(id)}>
        {label}
      </button>
    ))
  );
}
// #endregion

// #region searchBlockMenu BlockActionSection
export function MenuResults({ query }: { query: string }) {
  const { menu } = useBlockMenu({ keys }, () => show('image dialog'));
  return searchBlockMenu(menu, query).map(({ label, actions }) => (
    <p key={label}>
      {label}: {actions.map((action) => action.label).join(', ')}
    </p>
  ));
}
// #endregion

// #region trackBlockDrag BlockDragEvents DropSpot
export function dragHandle(page: HTMLElement, line: HTMLElement) {
  const events: BlockDragEvents = {
    keys: () => [key],
    onStart: () => line.toggleAttribute('hidden', false),
    onMove: (_, spot) => line.style.setProperty('top', `${spot?.line.top}px`),
    onEnd: (keys, place) => {
      line.toggleAttribute('hidden', true);
      if (place) dropBlocks(editor, keys, place);
    },
  };
  return (press: PointerEvent) => trackBlockDrag(editor, page, press, events);
}
// #endregion

// #region bindBlockMarquee
export function startMarquee(page: HTMLElement, box: HTMLElement) {
  const stop = new AbortController();
  bindBlockMarquee(
    editor,
    page,
    (area) => box.toggleAttribute('hidden', !area),
    stop.signal
  );
  return () => stop.abort();
}
// #endregion

// #region measureAreas BlockArea
export function Marks({ page }: { page: RefObject<HTMLElement | null> }) {
  const areas = page.current ? measureAreas(editor, page.current, keys) : [];
  return areas.map(({ key, top, bottom }) => (
    <div
      key={key}
      className="absolute inset-x-0 bg-accent/10"
      style={{ top, height: bottom - top }}
    />
  ));
}
// #endregion
