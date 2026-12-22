import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import { useCallback, useContext, useSyncExternalStore } from 'react';
import { StyleTrigger } from './block-style-button.tsx';
import {
  type BlockStyleTracker,
  blockStyleTracker,
  type StyleTarget,
} from './block-style-tracker.ts';
import { ImageToolbarContext } from './image-options.ts';
import { BlockStylePanel } from './panels-on-demand.tsx';

function CornerButton({
  tracker,
  active,
}: {
  tracker: BlockStyleTracker;
  active: StyleTarget;
}) {
  const [selected] = useLexicalNodeSelection(active.key);
  const hasImageToolbar = useContext(ImageToolbarContext);
  // The toolbar of a selected image sits in this place and has the button.
  if (active.block === 'image' && selected && hasImageToolbar) return null;
  return (
    <div className="absolute end-(--block-end) top-(--block-top) z-20 -translate-y-full pb-0.5">
      <StyleTrigger
        tracker={tracker}
        blockKey={active.key}
        className="size-6 min-w-6 border border-separator bg-overlay text-muted shadow-surface hover:text-foreground"
      />
    </div>
  );
}

/** The corner button of the current block and the panel of the open one. */
export function BlockStyleCorner() {
  const [editor] = useLexicalComposerContext();
  const tracker = blockStyleTracker(editor);
  const attach = useCallback(
    (element: HTMLSpanElement | null) =>
      tracker.attach(element?.parentElement ?? null),
    [tracker]
  );
  const { active, open } = useSyncExternalStore(
    tracker.subscribe,
    tracker.getSnapshot,
    tracker.getSnapshot
  );
  return (
    <>
      <span ref={attach} hidden />
      {active && active.block !== 'code' ? (
        <CornerButton tracker={tracker} active={active} />
      ) : null}
      {open ? (
        <BlockStylePanel
          key={open.key}
          editor={editor}
          target={open}
          close={tracker.close}
        />
      ) : null}
    </>
  );
}
