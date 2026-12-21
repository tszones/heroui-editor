import { useContext, useMemo } from 'react';
import type { EditorProps } from './editor-config.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { FloatingToolbar } from './floating-toolbar.tsx';
import { InsertOptions } from './insert-options.ts';
import { useSlashMenuRule } from './slash-menu.tsx';
import { suggestionMenuRule } from './suggestion-menu-rule.ts';
import { MenuSession } from './trigger-menus.tsx';

type WritingMenusProps = Pick<
  EditorProps,
  'mentions' | 'completions' | 'suggestionMenus' | 'comments' | 'commentAuthor'
> & { slashMenu: boolean; floatingToolbar: boolean };

/** Custom triggers, slash and built-in suggestions share one composer session. */
export function WritingMenus(props: WritingMenusProps) {
  const { emoji } = useContext(InsertOptions);
  const { writing } = useEditorMessages();
  const { rule: slash, dialog } = useSlashMenuRule();
  const { mentions, completions, suggestionMenus, slashMenu } = props;
  const menus = useMemo(
    () => [
      ...(suggestionMenus ?? []),
      ...(slashMenu ? [slash] : []),
      suggestionMenuRule({ emoji, mentions, completions }, writing.suggestions),
    ],
    [
      suggestionMenus,
      slashMenu,
      slash,
      emoji,
      mentions,
      completions,
      writing.suggestions,
    ]
  );
  return (
    <>
      {dialog ?? <MenuSession menus={menus} />}
      {props.floatingToolbar ? (
        <FloatingToolbar
          comments={props.comments}
          commentAuthor={props.commentAuthor}
        />
      ) : null}
    </>
  );
}
