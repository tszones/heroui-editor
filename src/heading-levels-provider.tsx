import { LexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { type ReactNode, useContext, useMemo, useState } from 'react';
import {
  bindHeadingLevels,
  defaultHeadingLevels,
  type HeadingLevel,
  HeadingLevels,
} from './heading-levels.ts';
import { useLatest } from './use-latest.ts';

/** Gives the menus and the keyboard of one editor its `headingLevels` prop. */
export function HeadingLevelsProvider({
  levels,
  children,
}: {
  levels?: readonly HeadingLevel[];
  children: ReactNode;
}) {
  // The frame also shows a load error before there is an editor.
  const editor = useContext(LexicalComposerContext)?.[0];
  const latest = useLatest(levels);
  useState(() => editor && bindHeadingLevels(editor, latest));
  // Hosts write the array inline, so compare what is in it.
  const value = useMemo(() => levels ?? defaultHeadingLevels, [levels?.join()]);
  return (
    <HeadingLevels.Provider value={value}>{children}</HeadingLevels.Provider>
  );
}
