import { type ReactNode, useMemo } from 'react';
import { withOldGroups } from './deprecated-messages.ts';
import {
  EditorMessagesContext,
  useEditorMessages,
} from './editor-messages.tsx';
import type { LocalizedText } from './localized-text.ts';
import { useLocalizedText } from './use-localized-text.ts';

/**
 * Names of the blocks in `extensions`, next to those of the built-in ones.
 * Every menu and announcement reads them there, and `messages` can still
 * rename a block.
 */
export function DefinedLabels({
  definitions,
  children,
}: {
  definitions: readonly { type: string; label: LocalizedText }[];
  children: ReactNode;
}) {
  const messages = useEditorMessages();
  const text = useLocalizedText();
  const names = JSON.stringify(
    definitions.map(({ type, label }) => [type, text(label)])
  );
  const value = useMemo(() => {
    const own = Object.fromEntries(JSON.parse(names));
    return withOldGroups({
      ...messages,
      blocks: { ...own, ...messages.blocks },
      slash: { ...own, ...messages.slash },
    });
  }, [messages, names]);
  return (
    <EditorMessagesContext value={value}>{children}</EditorMessagesContext>
  );
}
