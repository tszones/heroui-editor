import { useLocale } from '@heroui/react';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { useEffect, useLayoutEffect } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import { registerTextDirection } from './editor-text-direction.ts';
import { setLaneLabels } from './region-dom.ts';

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** What the document takes from the interface language. */
export function EditorDocumentLanguage() {
  const [editor] = useLexicalComposerContext();
  const { direction } = useLocale();
  const { writing } = useEditorMessages();
  const base = direction === 'rtl' ? 'rtl' : 'ltr';

  useIsomorphicLayoutEffect(
    () => registerTextDirection(editor, base),
    [editor, base]
  );
  useIsomorphicLayoutEffect(
    () =>
      setLaneLabels(editor, {
        first: writing.firstLane,
        second: writing.secondLane,
        third: writing.thirdLane,
        fourth: writing.fourthLane,
        fifth: writing.fifthLane,
        title: writing.laneTitle,
      }),
    [editor, writing]
  );

  return null;
}
