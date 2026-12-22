'use client';

import type { MentionSearch } from 'heroui-editor';
import { insertTrigger, useEditorMessages } from 'heroui-editor/blocks';
import { useLexicalComposerContext } from 'heroui-editor/runtime';
import { AtSign, Smile } from 'lucide-react';
import { ComposerButton } from './composer-controls';
import { EmojiGrid } from './emoji-grid';
import { MentionList } from './mention-list';

/** People and emoji: typed with `@` and `:`, or opened with these buttons. */
export function ComposerMenus({
  searchPeople,
}: {
  searchPeople?: MentionSearch;
}) {
  const [editor] = useLexicalComposerContext();
  const { emoji, mentions } = useEditorMessages();
  return (
    <>
      <ComposerButton
        label={mentions.label}
        className="text-muted"
        onPress={() => insertTrigger(editor, '@')}
      >
        <AtSign aria-hidden="true" className="size-4.5!" />
      </ComposerButton>
      <ComposerButton
        label={emoji.label}
        className="text-muted"
        onPress={() => insertTrigger(editor, ':')}
      >
        <Smile aria-hidden="true" className="size-4.5!" />
      </ComposerButton>
      <MentionList search={searchPeople} />
      <EmojiGrid />
    </>
  );
}
