import type { Transformer } from '@lexical/markdown';
import { $getEditor, type LexicalEditor } from 'lexical';

const known = new WeakMap<LexicalEditor, Transformer[]>();
let builtIn: Transformer[] = [];

/** For editors that use `markdownTransformers` without our extension. */
export const setBuiltInRules = (rules: Transformer[]): void => {
  builtIn = rules;
};

export const rulesOf = (editor: LexicalEditor): Transformer[] | undefined =>
  known.get(editor);

export const rememberRules = (
  editor: LexicalEditor,
  rules: Transformer[]
): void => {
  known.set(editor, rules);
};

/**
 * All rules, for blocks that hold blocks. They are in that list themselves, so
 * they ask for it here when they need it, and neither file has to load first.
 */
export const $markdownRules = (): Transformer[] =>
  known.get($getEditor()) ?? builtIn;
