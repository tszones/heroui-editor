import { $convertFromMarkdownString } from '@lexical/markdown';
import {
  CommentsPanel,
  createCommentThread,
  Editor,
  markdownTransformers,
  proposeEdits,
  SuggestionsPanel,
} from 'heroui-editor';
import {
  $createRangeSelection,
  $getRoot,
  $setSelection,
  type LexicalEditor,
} from 'lexical';
import { useMemo, useState } from 'react';
import type { Messages } from '../../i18n/messages/index.ts';
import { useI18n } from '../../i18n/provider.tsx';
import { releaseNotes } from './release-notes.ts';

/** Adds local sample edits and one comment, the way an app would. */
function annotate(editor: LexicalEditor, copy: Messages['themes']['review']) {
  const comment = editor.read(() => {
    const quote = $getRoot()
      .getAllTextNodes()
      .find((node) => node.getTextContent().includes(copy.quote));
    if (!quote) return null;
    const selection = $createRangeSelection();
    const start = quote.getTextContent().indexOf(copy.quote);
    selection.anchor.set(quote.getKey(), start, 'text');
    selection.focus.set(quote.getKey(), start + copy.quote.length, 'text');
    return selection;
  });
  if (comment)
    createCommentThread(editor, {
      content: copy.comment,
      author: copy.author,
      selection: comment,
    });
  proposeEdits(
    editor,
    copy.edits.map(([targetText = '', text = '']) => ({
      type: 'replace',
      targetText,
      text,
    }))
  );
  editor.update(() => $setSelection(null));
}

export function ReviewScene() {
  const { locale, t } = useI18n();
  const [editor, setEditor] = useState<LexicalEditor | null>(null);
  const copy = t.themes.review;
  const markdown = useMemo(() => releaseNotes(t.poster), [t.poster]);
  return (
    <div className="scene-review" key={locale}>
      <Editor
        aria-label={t.themes.scenes.review}
        canvas="surface"
        className="sheet"
        comments
        commentAuthor={copy.author}
        locale={locale}
        onEditorReady={(ready) => {
          setEditor(ready);
          queueMicrotask(() => annotate(ready, copy));
        }}
        seed={() => $convertFromMarkdownString(markdown, markdownTransformers)}
        toolbar="compact"
      />
      {editor ? (
        <div className="review-rail">
          <SuggestionsPanel editor={editor} />
          <CommentsPanel editor={editor} author={copy.author} />
        </div>
      ) : null}
    </div>
  );
}
