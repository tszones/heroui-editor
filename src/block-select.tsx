import { Button, Dropdown, Label } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { ChevronDown, Pilcrow } from 'lucide-react';

import { applyBlockType } from './block-commands.ts';
import { blockSpec, supportsBlock, textBlockSpecs } from './block-registry.ts';
import type { BlockType } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';

const iconClassName = 'size-4';

/** Block-type dropdown shared by the toolbar. */
export function BlockSelect({
  editor,
  block,
}: {
  editor: LexicalEditor;
  block: BlockType;
}) {
  const { blocks: labels, commands } = useEditorMessages();
  const active = blockSpec(block) ?? blockSpec('paragraph');
  const ActiveBlockIcon = active?.icon ?? Pilcrow;

  return (
    <Dropdown>
      <Button
        size="sm"
        variant="ghost"
        className="h-8 gap-1.5 rounded-md pe-1.5"
        isDisabled={active?.surface === 'regions'}
      >
        <ActiveBlockIcon className={iconClassName} />
        <span className="text-sm font-medium">
          {labels[block] ?? active?.label}
        </span>
        <ChevronDown className="size-3.5 text-muted" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu
          aria-label={commands.blockType}
          onAction={(key) => applyBlockType(editor, String(key))}
        >
          {textBlockSpecs
            .filter(({ id }) => supportsBlock(editor, id))
            .map((spec) => {
              const Icon = spec.icon;
              const label = labels[spec.id] ?? spec.label;
              return (
                <Dropdown.Item
                  key={spec.id}
                  id={spec.id}
                  textValue={label}
                  className="rounded-md"
                >
                  <Icon className="size-4 text-muted" />
                  <Label>{label}</Label>
                </Dropdown.Item>
              );
            })}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
