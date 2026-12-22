import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import {
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { type ReactNode, useCallback, useSyncExternalStore } from 'react';
import { BlockBoundary } from './block-boundary.tsx';
import { fieldEvents } from './block-fields.tsx';
import { focusIfNew } from './block-focus-new.ts';
import { removeBlock } from './block-node.ts';
import { BlockSettings } from './block-settings.tsx';
import type { BlockDefinition } from './define-block.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockData } from './use-block-data.ts';
import { useLocalizedText } from './use-localized-text.ts';

/** `block`: selected as a whole. `inside`: the caret is in its text. */
function readPlace(editor: LexicalEditor, key: NodeKey) {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    if ($isNodeSelection(selection)) return selection.has(key) ? 'block' : '';
    if (!$isRangeSelection(selection)) return '';
    const holds = selection.anchor
      .getNode()
      .getParentKeys()
      .some((parent) => parent === key);
    return holds || selection.anchor.key === key ? 'inside' : '';
  });
}

function usePlace(editor: LexicalEditor, key: NodeKey) {
  const read = () => readPlace(editor, key);
  return useSyncExternalStore(
    useCallback((notify) => editor.registerUpdateListener(notify), [editor]),
    read,
    read
  );
}

/** Draws one block from `extensions` inside the editor. */
export function DefinedBlock({
  definition,
  data: saved,
  blockKey,
  children,
}: {
  definition: BlockDefinition;
  data: object;
  blockKey: NodeKey;
  children?: ReactNode;
}) {
  const [editor] = useLexicalComposerContext();
  const isEditable = useLexicalEditable();
  const { blockStyles } = useEditorMessages();
  const name = useLocalizedText()(definition.label);
  const place = usePlace(editor, blockKey);
  const { View, Settings } = definition;
  const [data, update] = useBlockData(editor, blockKey, saved);
  const remove = useCallback(
    () => removeBlock(editor, blockKey),
    [editor, blockKey]
  );
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) focusIfNew(editor, blockKey, element);
    },
    [editor, blockKey]
  );
  return (
    <div
      ref={attach}
      className="group/block relative"
      {...fieldEvents(editor, blockKey)}
    >
      <BlockBoundary
        data={data}
        fallback={
          <>
            <p className="rounded-lg bg-default px-3 py-2 text-sm text-muted">
              {blockStyles.failed.replace('{block}', name)}
            </p>
            {children}
          </>
        }
      >
        <View
          data={data}
          update={update}
          remove={remove}
          isEditable={isEditable}
          isSelected={place === 'block'}
        >
          {children}
        </View>
        {Settings && isEditable ? (
          <BlockSettings name={name} isShown={place !== ''}>
            <Settings data={data} update={update} />
          </BlockSettings>
        ) : null}
      </BlockBoundary>
    </div>
  );
}
