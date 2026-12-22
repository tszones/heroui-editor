import { readText } from './project.ts';

export type ProblemId =
  | 'not-installed'
  | 'wrong-place'
  | 'not-downloaded'
  | 'empty-package'
  | 'editor-version'
  | 'react-version'
  | 'react-dom-version'
  | 'heroui-missing'
  | 'heroui-version'
  | 'tailwind-missing'
  | 'tailwind-version'
  | 'tailwind-not-running'
  | 'duplicate-react'
  | 'duplicate-lexical'
  | 'styles-missing'
  | 'styles-order'
  | 'styles-not-loaded'
  | 'styles-in-script'
  | 'styles-prefix'
  | 'colors-overridden'
  | 'colors-shared-names'
  | 'page-rules'
  | 'starter-styles'
  | 'component-too-new'
  | 'astro-direct-import'
  | 'astro-client'
  | 'astro-head';

export type ProblemTexts = Record<
  ProblemId,
  {
    /** What is wrong. */
    title: string;
    /** What that does to the editor. */
    why: string;
    /** What to do about it. */
    fix: string;
  }
>;

export type Problem = {
  id: ProblemId;
  /** An error breaks the editor. A warning only can. */
  severity: 'error' | 'warning';
  /** Absolute path. */
  file: string;
  line?: number;
  /** Fills the placeholders of the message. */
  values?: Record<string, string>;
  /** Present when the correction is certain. */
  repair?: (text: string) => string;
};

/** Line of the first match, so a message can point at it. */
export function lineOf(file: string, pattern: RegExp) {
  const text = readText(file);
  const index = text.search(pattern);
  return index < 0 ? undefined : text.slice(0, index).split('\n').length;
}
