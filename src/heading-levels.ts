import { HEADING } from '@lexical/markdown';
import { $getEditor, type LexicalEditor } from 'lexical';
import { createContext, type RefObject } from 'react';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export const defaultHeadingLevels: readonly HeadingLevel[] = [1, 2, 3, 4];

/** The levels the menus of this editor offer. */
export const HeadingLevels = createContext(defaultHeadingLevels);

/** `h2` is offered when level 2 is. Every other block always is. */
export function offersBlock(id: string, levels: readonly number[]): boolean {
  const level = /^h([1-6])$/.exec(id)?.[1];
  return !level || levels.includes(Number(level));
}

type Setting = RefObject<readonly HeadingLevel[] | undefined>;
const settings = new WeakMap<LexicalEditor, Setting>();

/** Lets key and typing rules, which live outside React, read the prop. */
export function bindHeadingLevels(editor: LexicalEditor, setting: Setting) {
  settings.set(editor, setting);
}

export function headingLevelsOf(
  editor: LexicalEditor
): readonly HeadingLevel[] {
  return settings.get(editor)?.current ?? defaultHeadingLevels;
}

/**
 * Typing `## ` makes a heading of an offered level. Without the setting every
 * level works, and import and paste always keep all six.
 */
export const headingTransformer: typeof HEADING = {
  ...HEADING,
  replace: (parent, children, match, isImport) => {
    const offered = settings.get($getEditor())?.current;
    if (!isImport && offered && !offersBlock(`h${match[1].length}`, offered))
      return false;
    return HEADING.replace(parent, children, match, isImport);
  },
};
