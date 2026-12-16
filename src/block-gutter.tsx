import { Button, Dropdown, Label, Tooltip } from '@heroui/react';
import {
  $getNodeByKey,
  $isRootNode,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { GripVertical, Plus } from 'lucide-react';
import { insertBlockAfter } from './block-insert.ts';
import { moveBlockBy } from './block-move.ts';
import { supportsBlock } from './block-registry.ts';
import { type BlockType, blockLabels } from './blocks.ts';
import { useBuiltInImage } from './image-insert.tsx';
import { insertTable } from './table.ts';

const insertableBlocks = { ...blockLabels, table: 'Table', image: 'Image' };

export interface HoveredBlock {
  key: string;
  top: number;
  height: number;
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

function MoveHandle({
  editor,
  blockKey,
  onDragStart,
  onDragEnd,
}: {
  editor: LexicalEditor;
  blockKey: string;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
}) {
  return (
    <Tooltip delay={600}>
      <button
        type="button"
        draggable
        aria-label="Move block: drag, or press Arrow Up and Arrow Down"
        className="inline-flex size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-default hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus"
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData(
            'application/x-heroui-editor-block',
            blockKey
          );
          event.dataTransfer.setData('text/plain', '');
          onDragStart(blockKey);
        }}
        onDragEnd={onDragEnd}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          moveBlockBy(
            editor,
            blockKey,
            event.key === 'ArrowUp' ? 'up' : 'down'
          );
        }}
      >
        <GripVertical className="size-3.5" />
      </button>
      <Tooltip.Content>Move block</Tooltip.Content>
    </Tooltip>
  );
}

interface BlockGutterProps {
  editor: LexicalEditor;
  hover: HoveredBlock;
  onMenuOpenChange: (open: boolean) => void;
  onImage: (selection: BaseSelection) => void;
  onDragStart: (key: string) => void;
  onDragEnd: () => void;
}

/**
 * The gutter controls for one block: insert below and reorder. It is positioned
 * by the editor, which owns pointer tracking, so this component stays presentational.
 */
export function BlockGutter({
  editor,
  hover,
  onMenuOpenChange,
  onImage,
  onDragStart,
  onDragEnd,
}: BlockGutterProps) {
  const builtInImage = useBuiltInImage();
  const blocks = Object.entries(insertableBlocks).filter(
    ([id]) => (builtInImage || id !== 'image') && supportsBlock(editor, id)
  );
  return (
    <div className="pointer-events-auto absolute inset-y-0 start-0 flex w-13 items-start justify-end gap-0.5 pt-1">
      <Dropdown onOpenChange={onMenuOpenChange}>
        <Tooltip delay={600}>
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="Insert block below"
            className="size-6 min-w-6 rounded-md text-muted hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </Button>
          <Tooltip.Content>Insert block below</Tooltip.Content>
        </Tooltip>
        <Dropdown.Popover>
          <Dropdown.Menu
            aria-label="Insert block"
            onAction={(key) => insert(editor, hover.key, String(key), onImage)}
          >
            {blocks.map(([id, label]) => (
              <Dropdown.Item key={id} id={id} textValue={label}>
                <Label>{label}</Label>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>

      <MoveHandle
        editor={editor}
        blockKey={hover.key}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      />
    </div>
  );
}
