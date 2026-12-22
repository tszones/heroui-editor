import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useContext, useMemo } from 'react';
import { useTriggerMenus } from './defined-menu-items.ts';
import type { EditorProps } from './editor-config.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FloatingToolbar } from './floating-toolbar.tsx';
import { ImageTools } from './image-tools.tsx';
import { InsertOptions } from './insert-options.ts';
import { ListNumberingHost } from './list-numbering-host.tsx';
import { EditorOverlayScope } from './overlay-scope.tsx';
import { useSlashMenuRule } from './slash-menu.tsx';
import { suggestionMenuRule } from './suggestion-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';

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
  floatingToolbar: NonNullable<EditorProps['floatingToolbar']>;
};

/** Custom triggers, slash and built-in suggestions share one composer session. */
export function WritingMenus(props: WritingMenusProps) {
  const [editor] = useLexicalComposerContext();
  const own = useTriggerMenus(editor);
  const { emoji } = useContext(InsertOptions);
  const { writing } = useEditorMessages();
  const { rule: slash, items, dialog } = useSlashMenuRule();
  const { mentions, completions, suggestionMenus, slashMenu } = props;
  const hasSlashMenu = slashMenu !== false;
  const menus = useMemo(
    () => [
      ...(suggestionMenus ?? []),
      ...own,
      ...(hasSlashMenu ? [slash] : []),
      suggestionMenuRule({ emoji, mentions, completions }, writing.suggestions),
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
      <EditorOverlayScope
        comments={props.comments}
        commentAuthor={props.commentAuthor}
      >
        {props.floatingToolbar === true ? (
          <FloatingToolbar />
        ) : (
          props.floatingToolbar || null
        )}
        <ImageTools toolbar={props.imageToolbar} />
      </EditorOverlayScope>
    </>
  );
}
