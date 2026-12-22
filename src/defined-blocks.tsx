import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { BlockBody } from './block-body.tsx';
import { $dataOf, $isDefinedNode, definedBlocks } from './block-node.ts';
import { nodeClassOf } from './block-node-class.tsx';
import type { BlockDefinition } from './define-block.ts';
import { DefinedBlock } from './defined-block.tsx';
import { useNodeSlots } from './use-node-slots.ts';

function readData(editor: LexicalEditor, key: NodeKey): object | null {
  return editor.getEditorState().read(() => {
    const node = $getNodeByKey(key);
    return $isDefinedNode(node) ? $dataOf(node) : null;
  });
}

function ContentBlock({
  definition,
  blockKey,
  frame,
}: {
  definition: BlockDefinition;
  blockKey: NodeKey;
  frame: Element;
}) {
  const [editor] = useLexicalComposerContext();
  const read = () => readData(editor, blockKey);
  const data = useSyncExternalStore(
    useCallback((notify) => editor.registerUpdateListener(notify), [editor]),
    read,
    read
  );
  const host = frame.parentElement;
  return data && host ? (
    <DefinedBlock definition={definition} data={data} blockKey={blockKey}>
      <BlockBody
        host={host}
        blockKey={blockKey}
        definition={definition}
        data={data}
      />
    </DefinedBlock>
  ) : null;
}

function BlocksOf({ definition }: { definition: BlockDefinition }) {
  const frames = useNodeSlots(
    nodeClassOf(definition),
    ':scope > [data-block-frame]'
  );
  return Array.from(frames, ([key, frame]) =>
    createPortal(
      <ContentBlock definition={definition} blockKey={key} frame={frame} />,
      frame,
      key
    )
  );
}

/** What views draw around the text of their blocks. */
export function DefinedBlocks() {
  const [editor] = useLexicalComposerContext();
  return definedBlocks(editor)
    .filter(({ content = 'none' }) => content !== 'none')
    .map((definition) => (
      <BlocksOf key={definition.type} definition={definition} />
    ));
}
