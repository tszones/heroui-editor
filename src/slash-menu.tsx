import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { type ReactNode, useContext, useMemo } from 'react';
import { supportsBlock } from './block-support.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { HeadingLevels, offersBlock } from './heading-levels.ts';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { useInsertMenu } from './insert-menu.tsx';
import { rememberSlashItem } from './slash-menu-groups.ts';
import { runSlashItem, slashItems } from './slash-menu-items.ts';
import { localizeSlashItems } from './slash-menu-labels.ts';
import { slashMenuRule } from './slash-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';

export function useSlashMenuRule() {
  const [editor] = useLexicalComposerContext();
  const messages = useEditorMessages();
  const builtInImage = useBuiltInImage();
  const levels = useContext(HeadingLevels);
  const { openImage, imageDialog } = useImageInsertion(editor);
  const { items: inserts, dialog } = useInsertMenu(editor);
  const items = useMemo(
    () =>
      localizeSlashItems(
        [...slashItems, ...inserts].filter(
          ({ id }) =>
            (builtInImage || id !== 'image') &&
            offersBlock(id, levels) &&
            supportsBlock(editor, id)
        ),
        messages
      ),
    [builtInImage, editor, inserts, levels, messages]
  );
  const rule = useMemo(
    () => ({
      ...slashMenuRule(
        items,
        (item) => {
          rememberSlashItem(item.id);
          runSlashItem(editor, item, openImage);
        },
        messages.commands.insertBlock
      ),
      renderItem: ({ item }: { item: { id?: string; title: string } }) => {
        const source = items.find((candidate) => candidate.id === item.id);
        const Icon = source?.icon;
        return (
          <>
            {Icon ? (
              <Icon className="heroui-editor-menu-icon size-4 shrink-0 text-muted" />
            ) : null}
            <span className="min-w-0 flex-1 break-words">{item.title}</span>
            {source?.hint ? (
              <span
                dir="auto"
                className="heroui-editor-menu-hint font-mono text-xs text-muted"
              >
                {source.hint}
              </span>
            ) : null}
          </>
        );
      },
    }),
    [editor, items, messages, openImage]
  );
  return { rule, items, dialog: dialog ?? imageDialog };
}

/**
 * The slash menu for a custom composer. Pass an element to replace the default
 * panel, as with `Editor.slashMenu`.
 */
export function SlashMenu({ children }: { children?: ReactNode }) {
  const { rule, items, dialog } = useSlashMenuRule();
  const menus = useMemo(() => [rule], [rule]);
  return (
    <>
      {dialog ?? (
        <MenuSession menus={menus} slashItems={items}>
          {children}
        </MenuSession>
      )}
    </>
  );
}
