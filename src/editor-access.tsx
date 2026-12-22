import { useLocale } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { mergeRegister } from '@lexical/utils';
import { useCallback } from 'react';
import { announce, bindAnnouncer } from './announce.ts';
import { registerChangeAnnouncer } from './announce-changes.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { registerTextControls } from './text-controls.ts';
import { registerTextExit } from './text-exit.ts';
import { registerTextFrame } from './text-frame.ts';
import { useLatest } from './use-latest.ts';

/**
 * Writing without a mouse and without seeing the screen: how Tab and Escape
 * leave the text, and the one place that tells a screen reader what happened.
 */
export function EditorAccess() {
  const [editor] = useLexicalComposerContext();
  const { locale } = useLocale();
  const voice = useLatest([useEditorMessages(), locale] as const);
  const bind = useCallback(
    (region: HTMLOutputElement | null) => {
      if (!region) return;
      const read = () => voice.current;
      const say = (key: 'outside' | 'tabLeaves') => () =>
        announce(editor, ({ announcements }) => announcements[key]);
      return mergeRegister(
        bindAnnouncer(editor, region, read),
        registerChangeAnnouncer(editor, read),
        registerTextControls(editor),
        registerTextExit(editor, say('tabLeaves')),
        registerTextFrame(editor, say('outside'))
      );
    },
    [editor, voice]
  );
  // Fixed, so that it never adds to what a box around the editor can scroll.
  return (
    <output
      ref={bind}
      aria-live="polite"
      data-editor-announcer=""
      className="sr-only fixed! start-0 top-0"
    />
  );
}
