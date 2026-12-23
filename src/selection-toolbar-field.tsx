import { useContext, useState } from 'react';
import { announce } from './announce.ts';
import { createCommentThread } from './comment-commands.ts';
import { CommentComposer } from './comment-composer.tsx';
import { useEditorMessages } from './editor-messages.tsx';
import { LinkInput } from './link-input.tsx';
import { $readLinkUrl, setLink } from './link-url.ts';
import { formatMessage } from './message-format.ts';
import { OverlayContext } from './overlay-scope.tsx';
import { returnToEditor } from './return-to-editor.ts';
import type { SelectionToolbarController } from './selection-toolbar-controller.ts';
import type { SelectionToolbarSnapshot } from './selection-toolbar-session.ts';
import { SuggestInput } from './suggest-input.tsx';
import { proposeSelectionEdit } from './suggestion-propose.ts';

/**
 * Reads the chosen words once. The field stays while it fades out, and by then
 * the suggestion has taken the text apart that the selection points into.
 */
function SuggestField({
  controller,
  draft,
  ...handlers
}: {
  controller: SelectionToolbarController;
  draft: SelectionToolbarSnapshot['draft'];
  onCancel: () => void;
  onSubmit: (text: string) => void;
}) {
  const [initialText] = useState(() =>
    controller.editor.getEditorState().read(() => draft?.getTextContent() ?? '')
  );
  return <SuggestInput initialText={initialText} {...handlers} />;
}

/** The link, comment or suggestion field that replaces the buttons. */
export function ToolbarField({
  controller,
  snapshot,
}: {
  controller: SelectionToolbarController;
  snapshot: SelectionToolbarSnapshot;
}) {
  const { editor } = controller;
  const { commentAuthor } = useContext(OverlayContext);
  const { comments } = useEditorMessages();
  const done = () => {
    controller.show('tools');
    returnToEditor(editor);
  };
  if (snapshot.view === 'comment')
    return (
      <CommentComposer
        onCancel={done}
        onSubmit={(content) => {
          createCommentThread(editor, {
            content,
            author: commentAuthor ?? comments.you,
            selection: snapshot.draft,
          });
          done();
          announce(editor, ({ announcements }) =>
            formatMessage(announcements.inserted, { block: comments.add })
          );
        }}
      />
    );
  if (snapshot.view === 'suggest')
    return (
      <SuggestField
        controller={controller}
        draft={snapshot.draft}
        onCancel={done}
        onSubmit={(text) => {
          proposeSelectionEdit(editor, text, { selection: snapshot.draft });
          done();
        }}
      />
    );
  const apply = (url: string | null) => {
    setLink(editor, url, { selection: snapshot.draft });
    done();
  };
  return (
    <LinkInput
      editor={editor}
      initialUrl={editor.getEditorState().read($readLinkUrl)}
      onApply={apply}
      onRemove={() => apply(null)}
      onCancel={done}
    />
  );
}
