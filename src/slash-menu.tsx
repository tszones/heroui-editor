import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useMemo } from 'react';
import { supportsBlock } from './block-registry.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { useInsertMenu } from './insert-menu.tsx';
import { runSlashItem, slashItems } from './slash-menu-items.ts';
import { localizeSlashItems } from './slash-menu-labels.ts';
import { slashMenuRule } from './slash-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';

export function useSlashMenuRule() {
  const [editor] = useLexicalComposerContext();
  const messages = useEditorMessages();
  const builtInImage = useBuiltInImage();
  const { openImage, imageDialog } = useImageInsertion(editor);
  const { items: inserts, dialog } = useInsertMenu(editor);
  const rule = useMemo(() => {
    const items = localizeSlashItems(
      [...slashItems, ...inserts].filter(
        ({ id }) =>
          (builtInImage || id !== 'image') && supportsBlock(editor, id)
      ),
      messages
    );
    return {
      ...slashMenuRule(
        items,
        (item) => runSlashItem(editor, item, openImage),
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
              <span className="heroui-editor-menu-hint font-mono text-xs text-muted">
                {source.hint}
              </span>
            ) : null}
          </>
        );
      },
    };
  }, [builtInImage, editor, inserts, messages, openImage]);
  return { rule, dialog: dialog ?? imageDialog };
}

/** Standalone slash composition uses the same session as Editor's writing menus. */
export function SlashMenu() {
  const { rule, dialog } = useSlashMenuRule();
  const menus = useMemo(() => [rule], [rule]);
  return <>{dialog ?? <MenuSession menus={menus} />}</>;
}
