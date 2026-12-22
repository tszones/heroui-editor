import { Button, Tooltip } from '@heroui/react';
import { GripVertical } from 'lucide-react';
import type { RefObject } from 'react';
import type { MoveDirection } from './block-edit.ts';
import type { HoveredBlock } from './block-hover.ts';
import { blockShortcutText } from './block-keys.ts';
import { handleSize } from './block-measure.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useApplePlatform } from './platform.ts';

interface BlockGutterProps {
  hover: HoveredBlock;
  button: RefObject<HTMLButtonElement | null>;
  isOpen: boolean;
  onOpen: () => void;
  onMove: (direction: MoveDirection) => void;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
}

/** The handle beside a block, shared by pointer, keyboard and touch. */
export function BlockGutter({
  hover,
  button,
  isOpen,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: BlockGutterProps) {
  const { writing } = useEditorMessages();
  const apple = useApplePlatform();
  const size = hover.nested ? handleSize.nested : handleSize.document;
  return (
    <div
      data-block-gutter
      className={`absolute z-20 flex justify-center ${hover.nested ? '' : 'w-8'}`}
      style={{ insetInlineStart: hover.start, top: hover.top }}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(
          'application/x-heroui-editor-block',
          hover.key
        );
        event.dataTransfer.setData('text/plain', '');
        onDragStart(hover.key);
      }}
      onDragEnd={onDragEnd}
    >
      <Tooltip delay={600} isDisabled={isOpen}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={writing.blockActionsHint}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className="min-w-0 rounded-md text-muted hover:bg-default hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus aria-expanded:bg-default motion-reduce:transition-none"
          style={{ width: size, height: size }}
          ref={(element) => {
            element?.setAttribute('draggable', 'true');
            button.current = element;
          }}
          onPress={onOpen}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            onMove(event.key === 'ArrowUp' ? 'up' : 'down');
          }}
        >
          <GripVertical className="size-4" />
        </Button>
        <Tooltip.Content>
          {writing.blockActionsHint}
          <kbd className="ms-2 font-sans text-muted">
            {blockShortcutText('menu', apple)}
          </kbd>
        </Tooltip.Content>
      </Tooltip>
    </div>
  );
}
