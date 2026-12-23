import type { LexicalEditor } from 'lexical';
import { blockSpec } from './block-registry.ts';
import { supportsBlock } from './block-support.ts';
import type { BlockType } from './blocks.ts';
import { useFirstMessages } from './first-messages.tsx';
import { IconButton } from './icon-button.tsx';
import { whileWriting } from './writing-on-demand.tsx';

const listTypes = ['bullet', 'number'] as const satisfies readonly BlockType[];

/**
 * Lists, and a quote on request. The block menu also offers them; these stay on
 * screen, and pressing the active one goes back to text.
 */
export function ListButtons({
  editor,
  block,
  include = listTypes,
}: {
  editor: LexicalEditor;
  block: BlockType;
  include?: readonly ('bullet' | 'number' | 'quote')[];
}) {
  const { blocks } = useFirstMessages();
  return (
    <>
      {include.map((id) => {
        const spec = blockSpec(id);
        if (!spec || !supportsBlock(editor, id)) return null;
        return (
          <IconButton
            key={id}
            label={blocks[id]}
            icon={spec.icon}
            isSelected={block === id}
            onPress={() =>
              whileWriting(editor, ({ setBlockType }) =>
                setBlockType(editor, block === id ? 'paragraph' : id)
              )
            }
          />
        );
      })}
    </>
  );
}
