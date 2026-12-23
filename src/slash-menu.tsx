import { type ReactNode, useContext, useMemo } from 'react';
import { supportsBlock } from './block-support.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { HeadingLevels, offersBlock } from './heading-levels.ts';
import { useBuiltInImage, useImageInsertion } from './image-insert.tsx';
import { useInsertMenu } from './insert-menu.tsx';
import type { MenuSessionRule } from './menu-session-rules.ts';
import { sentenceMenuRule } from './sentence-menu-rule.ts';
import { rememberSlashItem } from './slash-menu-groups.ts';
import {
  runSlashItem,
  type SlashItem,
  slashItems,
} from './slash-menu-items.ts';
import { localizeSlashItems } from './slash-menu-labels.ts';
import { slashMenuRule } from './slash-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

function SlashRow({ title, source }: { title: string; source?: SlashItem }) {
  const Icon = source?.icon;
  return (
    <>
      {Icon ? (
        <Icon className="heroui-editor-menu-icon size-4 shrink-0 text-muted" />
      ) : null}
      <span className="min-w-0 flex-1 break-words">{title}</span>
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
}

export function useSlashMenuRules() {
  const editor = useEditorComposer();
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
  const rules = useMemo(() => {
    const run = (item: SlashItem) => {
      rememberSlashItem(item.id);
      runSlashItem(editor, item, openImage);
    };
    const label = messages.commands.insertBlock;
    const renderItem: MenuSessionRule['renderItem'] = ({ item }) => (
      <SlashRow
        title={item.title}
        source={items.find((candidate) => candidate.id === item.id)}
      />
    );
    return [
      { ...slashMenuRule(items, run, label), renderItem },
      { ...sentenceMenuRule(items, run, label), renderItem },
    ];
  }, [editor, items, messages, openImage]);
  return { rules, items, dialog: dialog ?? imageDialog };
}

/**
 * The slash menu for a custom composer. Pass an element to replace the default
 * panel, as with `Editor.slashMenu`.
 */
export function EditorSlashMenu({ children }: { children?: ReactNode }) {
  const { rules, items, dialog } = useSlashMenuRules();
  return (
    <>
      {dialog ?? (
        <MenuSession menus={rules} slashItems={items}>
          {children}
        </MenuSession>
      )}
    </>
  );
}
