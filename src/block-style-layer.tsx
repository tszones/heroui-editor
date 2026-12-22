import { Button, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
import type { NodeKey } from 'lexical';
import { Palette } from 'lucide-react';
import { useCallback, useContext, useSyncExternalStore } from 'react';
import { BlockStylesContext } from './block-style-context.tsx';
import { setOfferedStyles } from './block-style-extension.ts';
import { BlockStylePanel } from './block-style-panel.tsx';
import {
  type BlockStyleTracker,
  blockStyleTracker,
  type StyleTarget,
} from './block-style-tracker.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { ImageToolbarContext } from './image-options.ts';

function StyleTrigger({
  tracker,
  blockKey,
  className,
}: {
  tracker: BlockStyleTracker;
  blockKey: NodeKey;
  className?: string;
}) {
  const { blockStyles } = useEditorMessages();
  const { open } = useSyncExternalStore(
    tracker.subscribe,
    tracker.getSnapshot,
    tracker.getSnapshot
  );
  const isOpen = open?.key === blockKey;
  return (
    <Tooltip delay={600}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={blockStyles.open}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onPress={() => (isOpen ? tracker.close() : tracker.open(blockKey))}
        className={cn('rounded-md text-muted', className ?? 'size-8 min-w-8')}
      >
        <Palette aria-hidden="true" className="size-3.5" />
      </Button>
      <Tooltip.Content>{blockStyles.open}</Tooltip.Content>
    </Tooltip>
  );
}

/**
 * Opens the styles of a block. Put it in the header of a code style; other
 * blocks get one at their corner. Renders nothing when there is no choice.
 */
export function BlockStyleButton({
  blockKey,
  className,
}: {
  blockKey: NodeKey;
  className?: string;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const styles = useContext(BlockStylesContext);
  if (!editable || !styles.code) return null;
  return (
    <StyleTrigger
      tracker={blockStyleTracker(editor)}
      blockKey={blockKey}
      className={className}
    />
  );
}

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

/**
 * The corner button of the current block and the panel of the open one. Put it
 * in the positioned element around the text.
 */
export function BlockStyleLayer() {
  const [editor] = useLexicalComposerContext();
  const styles = useContext(BlockStylesContext);
  const { blockStyles } = useEditorMessages();
  const tracker = blockStyleTracker(editor);
  const offer = useCallback(
    (element: HTMLSpanElement | null) => {
      if (element) setOfferedStyles(editor, styles, blockStyles.total);
    },
    [editor, styles, blockStyles.total]
  );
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
      <span ref={offer} hidden />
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
