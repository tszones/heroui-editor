import { useLexicalEditable } from '@lexical/react/useLexicalEditable';
import type { LexicalEditor, NodeKey } from 'lexical';
import { type ReactNode, useCallback, useMemo } from 'react';
import { BlockBoundary } from './block-boundary.tsx';
import { enterFields, fieldEvents } from './block-fields.tsx';
import { removeBlock } from './block-node.ts';
import { ownerOf } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';
import { FailedBlock } from './failed-block.tsx';
import { useFirstMessages } from './first-messages.tsx';
import { useBlockData } from './use-block-data.ts';
import { useBlockPlace } from './use-block-place.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLocalizedText } from './use-localized-text.ts';
import {
  BlockSettings,
  BlockToolbar,
  whileWriting,
} from './writing-on-demand.tsx';

function useBlockActions(editor: LexicalEditor, key: NodeKey) {
  return useMemo(
    () => ({
      remove: () => removeBlock(editor, key),
      addItem: () =>
        whileWriting(editor, ({ addItem }) => addItem(editor, key)),
      addItems: (list: readonly object[]) =>
        whileWriting(editor, ({ addItems }) => addItems(editor, key, list)),
    }),
    [editor, key]
  );
}

function setHidden(element: HTMLElement | null, isHidden: boolean): void {
  const host = element?.closest<HTMLElement>('[data-block]');
  if (host) host.hidden = isHidden;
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
  const editor = useEditorComposer();
  const isEditable = useLexicalEditable();
  const name = useLocalizedText()(definition.label);
  const { blockStyles } = useFirstMessages();
  const { focus, hasToolbar, isHidden, ...place } = useBlockPlace(
    editor,
    blockKey
  );
  const { View, Settings, Toolbar } = definition;
  const [data, update] = useBlockData(editor, blockKey, saved);
  const actions = useBlockActions(editor, blockKey);
  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      setHidden(element, isHidden);
      return enterFields(editor, blockKey, element);
    },
    [editor, blockKey, isHidden]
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
            <Toolbar data={data} update={update} {...actions} {...place} />
          </BlockToolbar>
        ) : null}
        <View
          data={data}
          update={update}
          isEditable={isEditable}
          isSelected={focus === 'block'}
          {...actions}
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
