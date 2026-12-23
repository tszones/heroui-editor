import { useContext, useMemo } from 'react';
import { CommandNoticeBar } from './command-notice-bar.tsx';
import { useInlineSuggestions, useTriggerMenus } from './defined-menu-items.ts';
import type { EditorProps } from './editor-config.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { useEmojiNames } from './emoji-names.ts';
import { EditorSelectionToolbar } from './floating-toolbar.tsx';
import { ImageTools } from './image-tools.tsx';
import { InsertOptions } from './insert-options.ts';
import { ListNumberingHost } from './list-numbering-host.tsx';
import { EditorOverlayScope } from './overlay-scope.tsx';
import { useSlashMenuRule } from './slash-menu.tsx';
import { suggestionMenuRule } from './suggestion-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';
import { useEditorComposer } from './use-editor-instance.ts';

type WritingMenusProps = Pick<
  EditorProps,
  | 'mentions'
  | 'completions'
  | 'suggestionMenus'
  | 'comments'
  | 'commentAuthor'
  | 'imageToolbar'
> & {
  slashMenu: NonNullable<EditorProps['slashMenu']>;
  selectionToolbar: NonNullable<EditorProps['selectionToolbar']>;
};

/** Custom triggers, slash and built-in suggestions share one composer session. */
export function WritingMenus(props: WritingMenusProps) {
  const editor = useEditorComposer();
  const own = useTriggerMenus(editor);
  const { emoji } = useContext(InsertOptions);
  const { writing } = useEditorMessages();
  const { names, ask } = useEmojiNames();
  const { rule: slash, items, dialog } = useSlashMenuRule();
  const { mentions, completions, suggestionMenus, slashMenu } = props;
  const more = useInlineSuggestions(editor);
  const hasSlashMenu = slashMenu !== false;
  const menus = useMemo(
    () => [
      ...(suggestionMenus ?? []),
      ...own,
      ...(hasSlashMenu ? [slash] : []),
      suggestionMenuRule(
        {
          emoji,
          mentions,
          completions,
          emojiNames: names,
          askEmojiNames: ask,
          more,
        },
        writing.suggestions
      ),
    ],
    [
      suggestionMenus,
      own,
      hasSlashMenu,
      slash,
      emoji,
      mentions,
      completions,
      writing.suggestions,
      names,
      ask,
      more,
    ]
  );
  return (
    <>
      {dialog ?? (
        <MenuSession menus={menus} slashItems={items}>
          {typeof slashMenu === 'boolean' ? undefined : slashMenu}
        </MenuSession>
      )}
      <ListNumberingHost />
      <CommandNoticeBar />
      <EditorOverlayScope
        comments={props.comments}
        commentAuthor={props.commentAuthor}
      >
        {props.selectionToolbar === true ? (
          <EditorSelectionToolbar />
        ) : (
          props.selectionToolbar || null
        )}
        <ImageTools toolbar={props.imageToolbar} />
      </EditorOverlayScope>
    </>
  );
}
