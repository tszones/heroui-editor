import { Button, Spinner } from '@heroui/react';
import { useCallback, useSyncExternalStore } from 'react';
import { readNotice, showNotice, watchNotice } from './command-notice.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { NoticeBar } from './notice-bar.tsx';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLocalizedText } from './use-localized-text.ts';

/** Shows what the commands in `extensions` have to say. */
export function CommandNoticeBar() {
  const editor = useEditorComposer();
  const text = useLocalizedText();
  const { commands } = useEditorMessages();
  const notice = useSyncExternalStore(
    useCallback((listener) => watchNotice(editor, listener), [editor]),
    () => readNotice(editor),
    () => null
  );
  if (!notice) return null;
  const isError = notice.tone === 'error';
  return (
    <NoticeBar isError={isError}>
      {isError ? null : <Spinner aria-hidden="true" size="sm" />}
      <span className="min-w-0 break-words">{text(notice.text)}</span>
      {isError ? (
        <Button
          size="sm"
          variant="ghost"
          onPress={() => showNotice(editor, null)}
        >
          {commands.dismiss}
        </Button>
      ) : null}
    </NoticeBar>
  );
}
