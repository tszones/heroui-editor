import type { LexicalEditor } from 'lexical';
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

/** What the prop says, or nothing when an editor was not given any levels. */
export const chosenLevelsOf = (
  editor: LexicalEditor
): readonly HeadingLevel[] | undefined => settings.get(editor)?.current;
