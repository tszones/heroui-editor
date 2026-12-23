import { useLocale } from '@heroui/react';
import { mergeRegister } from '@lexical/utils';
import { useCallback, useContext } from 'react';
import { bindAnnouncer, say } from './announcer.ts';
import { EditorMessagesContext, readFirstMessages } from './first-messages.tsx';
import { registerFormFields } from './form-fields.ts';
import { registerTextFrame } from './text-frame.ts';
import { useEditorComposer } from './use-editor-instance.ts';
import { useLatest } from './use-latest.ts';
import { withWriting } from './writing-on-demand.tsx';

/**
 * Writing without a mouse and without seeing the screen: how Tab and Escape
 * leave the text, and the one place that tells a screen reader what happened.
 */
export function EditorAccess() {
  const editor = useEditorComposer();
  const { locale } = useLocale();
  const voice = useLatest([useContext(EditorMessagesContext), locale] as const);
  const bind = useCallback(
    (region: HTMLOutputElement | null) => {
      if (!region) return;
      const read = () => voice.current;
      return mergeRegister(
        bindAnnouncer(editor, region, read),
        registerFormFields(editor),
        withWriting((part) => part.registerWritingAccess(editor)),
        registerTextFrame(editor, () =>
          say(
            editor,
            (source) => readFirstMessages(source).announcements.outside
          )
        )
      );
    },
    [editor, voice]
  );
  // An open menu hides the rest of the page, except what has this attribute.
  // Fixed, so that it never adds to what a box around the editor can scroll.
  return (
    <output
      ref={bind}
      aria-live="polite"
      data-editor-announcer=""
      data-live-announcer="true"
      className="sr-only fixed! start-0 top-0"
    />
  );
}
