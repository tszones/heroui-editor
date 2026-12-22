import type { LexicalEditor } from 'lexical';
import { setBlockType } from './block-commands.ts';
import { blockSpec } from './block-registry.ts';
import { supportsBlock } from './block-support.ts';
import type { BlockType } from './blocks.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { IconButton } from './icon-button.tsx';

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
        return (
          <IconButton
            key={id}
            label={blocks[id]}
            icon={spec.icon}
            isSelected={block === id}
            onPress={() => setBlockType(editor, id)}
          />
        );
      })}
    </>
  );
}
