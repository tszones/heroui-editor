import { type ReactNode, useContext, useMemo } from 'react';
import { EditorMessagesContext } from './first-messages.tsx';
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
  const source = useContext(EditorMessagesContext);
  const text = useLocalizedText();
  const names = JSON.stringify(
    definitions.map(({ type, label }) => [type, text(label)])
  );
  const value = useMemo(
    () => ({ ...source, names: Object.fromEntries(JSON.parse(names)) }),
    [source, names]
  );
  return (
    <EditorMessagesContext value={value}>{children}</EditorMessagesContext>
  );
}
