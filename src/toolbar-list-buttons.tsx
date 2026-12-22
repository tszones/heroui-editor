import { ToggleButton, Tooltip } from '@heroui/react';
import type { LexicalEditor } from 'lexical';
import { applyBlockType } from './block-commands.ts';
import { blockSpec } from './block-registry.ts';
import { supportsBlock } from './block-support.ts';
import type { BlockType } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';

const listTypes = ['bullet', 'number'] as const satisfies readonly BlockType[];

/** Bulleted and numbered lists. The block menu also offers them; this row keeps both on screen. */
export function ListButtons({
  editor,
  block,
}: {
  editor: LexicalEditor;
  block: BlockType;
}) {
  const { blocks } = useEditorMessages();
  return (
    <>
      {listTypes.map((id) => {
        const spec = blockSpec(id);
        if (!spec || !supportsBlock(editor, id)) return null;
        const Icon = spec.icon;
        return (
          <Tooltip key={id} delay={600}>
            <ToggleButton
              isIconOnly
              size="sm"
              variant="ghost"
              aria-label={blocks[id]}
              isSelected={block === id}
              className="size-8 min-w-8 rounded-md"
              onPress={() => applyBlockType(editor, id)}
            >
              <Icon className="size-4" />
            </ToggleButton>
            <Tooltip.Content>{blocks[id]}</Tooltip.Content>
          </Tooltip>
        );
      })}
    </>
  );
}
