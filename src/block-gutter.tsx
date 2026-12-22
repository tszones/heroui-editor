import {
  Button,
  Dropdown,
  Header,
  Label,
  Popover,
  Separator,
  Tooltip,
} from '@heroui/react';
import {
  $getNodeByKey,
  $isRootNode,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { GripVertical } from 'lucide-react';
import { useState } from 'react';

import {
  type BlockActionItem,
  blockActionGroups,
  itemIconClassName,
} from './block-actions.ts';
import { insertBlockAfter } from './block-insert.ts';
import { moveBlockBy } from './block-move.ts';
import type { BlockType } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBuiltInImage } from './image-insert.tsx';
import { insertTable } from './table.ts';

export interface HoveredBlock {
  key: string;
  top: number;
  height: number;
  start: number;
}

function insert(
  editor: LexicalEditor,
  blockKey: string,
  key: string,
  onImage: (selection: BaseSelection) => void
) {
  if (key !== 'table' && key !== 'image') {
    insertBlockAfter(editor, blockKey, key as BlockType);
    return;
  }
  editor.update(() => {
    const block = $getNodeByKey(blockKey);
    const root = block?.getParent();
    if (!block || !$isRootNode(root)) return;
    const index = block.getIndexWithinParent() + 1;
    const selection = root.select(index, index).clone();
    if (key === 'image') onImage(selection);
    else insertTable(editor, 3, 3, selection);
  });
}

interface BlockGutterProps {
  editor: LexicalEditor;
  hover: HoveredBlock;
  onMenuOpenChange: (open: boolean) => void;
  onImage: (selection: BaseSelection) => void;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
}

function BlockActionMenuItem({ item }: { item: BlockActionItem }) {
  const Icon = item.icon;
  return (
    <Dropdown.Item
      id={item.id}
      textValue={item.accessibleLabel}
      aria-label={item.accessibleLabel}
      className="px-2.5"
    >
      <Icon className={itemIconClassName} />
      <Label>{item.label}</Label>
    </Dropdown.Item>
  );
}

function BlockActionsMenu({
  editor,
  hover,
  onImage,
  onClose,
}: Pick<BlockGutterProps, 'editor' | 'hover' | 'onImage'> & {
  onClose: () => void;
}) {
  const builtInImage = useBuiltInImage();
  const messages = useEditorMessages();
  const { writing } = messages;
  const groups = blockActionGroups(builtInImage, messages);
  return (
    <Dropdown.Menu
      aria-label={writing.blockActions}
      autoFocus="first"
      className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-1 [scrollbar-width:thin]"
      onAction={(key) => {
        onClose();
        const action = String(key);
        if (action === 'moveUp' || action === 'moveDown') {
          moveBlockBy(editor, hover.key, action === 'moveUp' ? 'up' : 'down');
        } else insert(editor, hover.key, action, onImage);
      }}
    >
      <Dropdown.Section>
        <Header className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted">
          {writing.move}
        </Header>
        {groups.move.map((item) => (
          <BlockActionMenuItem key={item.id} item={item} />
        ))}
      </Dropdown.Section>
      <Separator />
      <Dropdown.Section>
        <Header className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted">
          {writing.insertBelow}
        </Header>
        {groups.insert.map((item) => (
          <BlockActionMenuItem key={item.id} item={item} />
        ))}
      </Dropdown.Section>
    </Dropdown.Menu>
  );
}

/** One compact overlay, shared by pointer, keyboard and touch interactions. */
export function BlockGutter({
  editor,
  hover,
  onMenuOpenChange,
  onImage,
  onDragStart,
  onDragEnd,
}: BlockGutterProps) {
  const [open, setOpen] = useState(false);
  const { writing } = useEditorMessages();
  const changeOpen = (next: boolean) => {
    setOpen(next);
    onMenuOpenChange(next);
  };
  return (
    <div
      className="pointer-events-auto absolute top-0 flex w-8 justify-center"
      style={{ insetInlineStart: hover.start }}
      draggable
      onDragStart={(event) => {
        changeOpen(false);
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
      <Popover isOpen={open} onOpenChange={changeOpen}>
        <Tooltip delay={600}>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label={writing.blockActionsHint}
            className="h-7 w-7 min-w-7 rounded-md text-muted hover:bg-default hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
            ref={(element) => {
              element?.setAttribute('draggable', 'true');
            }}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
              event.preventDefault();
              moveBlockBy(
                editor,
                hover.key,
                event.key === 'ArrowUp' ? 'up' : 'down'
              );
            }}
          >
            <GripVertical className="size-4" />
          </Button>
          <Tooltip.Content>{writing.blockActionsHint}</Tooltip.Content>
        </Tooltip>
        <Popover.Content
          data-editor-overlay=""
          placement="bottom start"
          maxHeight={480}
          className="flex w-[min(16.5rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-separator bg-overlay p-0 text-overlay-foreground shadow-overlay [backdrop-filter:blur(var(--glass-blur,0px))] motion-reduce:data-[entering=true]:animate-none motion-reduce:data-[exiting=true]:animate-none"
        >
          <BlockActionsMenu
            editor={editor}
            hover={hover}
            onImage={onImage}
            onClose={() => changeOpen(false)}
          />
        </Popover.Content>
      </Popover>
    </div>
  );
}
