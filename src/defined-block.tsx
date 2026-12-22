import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { NodeKey } from 'lexical';
import { type ReactNode, useCallback } from 'react';
import { BlockBoundary } from './block-boundary.tsx';
import { fieldEvents } from './block-fields.tsx';
import { focusIfNew } from './block-focus-new.ts';
import { FailedBlock } from './block-html.tsx';
import { addItem } from './block-items.ts';
import { removeBlock } from './block-node.ts';
import { ownerOf } from './block-owner.ts';
import { BlockSettings } from './block-settings.tsx';
import { BlockToolbar } from './block-toolbar.tsx';
import type { BlockDefinition } from './define-block.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBlockData } from './use-block-data.ts';
import { useBlockPlace } from './use-block-place.ts';
import { useLocalizedText } from './use-localized-text.ts';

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
  const name = useLocalizedText()(definition.label);
  const { blockStyles } = useEditorMessages();
  const { focus, hasToolbar, ...place } = useBlockPlace(editor, blockKey);
  const { View, Settings, Toolbar } = definition;
  const [data, update] = useBlockData(editor, blockKey, saved);
  const remove = useCallback(
    () => removeBlock(editor, blockKey),
    [editor, blockKey]
  );
  const add = useCallback(() => addItem(editor, blockKey), [editor, blockKey]);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) focusIfNew(editor, blockKey, element);
    },
    [editor, blockKey]
  );
  return (
    <div
      ref={attach}
      data-block-view=""
      className="group/block relative"
      {...fieldEvents(editor, blockKey)}
    >
      <BlockBoundary
        data={data}
        notice={<FailedBlock name={name} text={blockStyles.failed} />}
        rest={children}
      >
        {Toolbar && isEditable ? (
          <BlockToolbar
            name={name}
            isShown={hasToolbar}
            isItem={ownerOf(definition) !== undefined}
          >
            <Toolbar
              data={data}
              update={update}
              remove={remove}
              addItem={add}
              {...place}
            />
          </BlockToolbar>
        ) : null}
        <View
          data={data}
          update={update}
          remove={remove}
          isEditable={isEditable}
          isSelected={focus === 'block'}
          addItem={add}
          {...place}
        >
          {children}
        </View>
        {Settings && isEditable ? (
          <BlockSettings name={name} isShown={focus !== ''}>
            <Settings data={data} update={update} />
          </BlockSettings>
        ) : null}
      </BlockBoundary>
    </div>
  );
}
