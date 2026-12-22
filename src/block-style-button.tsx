import { Button, Tooltip } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { NodeKey } from 'lexical';
import { Palette } from 'lucide-react';
import { useContext, useSyncExternalStore } from 'react';
import { BlockStylesContext } from './block-style-context.tsx';
import {
  type BlockStyleTracker,
  blockStyleTracker,
} from './block-style-tracker.ts';
import { cn } from './cn.ts';
import { useEditorMessages } from './editor-messages.tsx';

export function StyleTrigger({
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
