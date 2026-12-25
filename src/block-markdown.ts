import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  BOLD_ITALIC_STAR,
  BOLD_ITALIC_UNDERSCORE,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  CHECK_LIST,
  HEADING,
  INLINE_CODE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  LINK,
  ORDERED_LIST,
  QUOTE,
  registerMarkdownShortcuts,
  STRIKETHROUGH,
  type Transformer,
  UNORDERED_LIST,
} from '@lexical/markdown';
import { mergeRegister } from '@lexical/utils';
import type { EditorState, LexicalEditor, NodeKey } from 'lexical';
import { registerCaretInView } from './caret-in-view.ts';
import { registerClickBeside } from './click-beside.ts';
import { codeTransformer, typingTransformer } from './markdown-code.ts';
import { registerMarkdownPaste } from './markdown-paste.ts';
import { replayTyping } from './replay-typing.ts';
import { registerPunctuation } from './typed-punctuation.ts';
import { historyOf } from './undo-state.ts';
import { registerUndoSteps } from './undo-steps.ts';

/** Loaded after the page has drawn. Import it with `import()` only. */
export const headingRules = [HEADING];
export const quoteRules = [QUOTE];
export const listRules = [UNORDERED_LIST, ORDERED_LIST];
export const checkListRules = [CHECK_LIST];
export const linkRules = [LINK];
export const codeRules = [codeTransformer];

const textRules = [
  INLINE_CODE,
  BOLD_ITALIC_STAR,
  BOLD_ITALIC_UNDERSCORE,
  BOLD_STAR,
  BOLD_UNDERSCORE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  STRIKETHROUGH,
];

/** Every rule an editor needs, in the order they have to be tried. */
function markdownRules(blocks: readonly Transformer[]): Transformer[] {
  // The bulleted rule would otherwise claim `- [ ] item` first.
  const isCheckList = (rule: Transformer) => rule === CHECK_LIST;
  return [
    ...blocks.filter(isCheckList),
    ...blocks.filter((rule) => !isCheckList(rule)),
    ...textRules,
  ];
}

export function markdownOf(
  state: EditorState,
  rules: readonly Transformer[],
  editor: LexicalEditor
): string {
  const all = markdownRules(rules);
  return state.read(() => $convertToMarkdownString(all), { editor });
}

/** Replaces the document. Runs in an update. */
export function $readMarkdown(
  markdown: string,
  rules: readonly Transformer[]
): void {
  $convertFromMarkdownString(
    markdown.replace(/\r\n?/g, '\n'),
    markdownRules(rules)
  );
}

export function registerMarkdown(
  editor: LexicalEditor,
  rules: readonly Transformer[],
  typed: ReadonlySet<NodeKey>
): () => void {
  const all = markdownRules(rules);
  return mergeRegister(
    registerPunctuation(editor, all),
    registerMarkdownShortcuts(editor, all.map(typingTransformer)),
    registerMarkdownPaste(editor, all),
    registerCaretInView(editor),
    registerClickBeside(editor),
    registerUndoSteps(editor, () => historyOf(editor)),
    replayTyping(editor, typed)
  );
}
