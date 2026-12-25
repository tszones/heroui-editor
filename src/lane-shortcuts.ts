import { $isCodeNode } from '@lexical/code';
import {
  type ElementTransformer,
  type MultilineElementTransformer,
  registerMarkdownShortcuts,
  type Transformer,
} from '@lexical/markdown';
import { mergeRegister } from '@lexical/utils';
import {
  $addUpdateTag,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  COLLABORATION_TAG,
  COMMAND_PRIORITY_LOW,
  COMPOSITION_END_TAG,
  type EditorState,
  type ElementNode,
  HISTORIC_TAG,
  HISTORY_PUSH_TAG,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
  type TextNode,
} from 'lexical';
import { $acceptsBlockShortcut, $isBlockContainer } from './block-tree.ts';
import { letteredListRule } from './list-numbering-rule.ts';
import { registerPunctuation } from './typed-punctuation.ts';
import { typingTransformer } from './markdown-code.ts';
import { $isSplitLaneNode } from './split-block.ts';

type BlockRule = ElementTransformer | MultilineElementTransformer;

const isBlockRule = (rule: Transformer): rule is BlockRule =>
  rule.type === 'element' || rule.type === 'multiline-element';

/** The caret in the first text of a line that stands in a column. */
function $laneText(): { text: TextNode; offset: number } | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const text = selection.anchor.getNode();
  if (!$isTextNode(text) || text.hasFormat('code')) return null;
  const line = text.getParent();
  const lane = line?.getParent();
  // A title stays one line of text.
  if (!$isSplitLaneNode(lane) || !$isBlockContainer(lane)) return null;
  if ($isCodeNode(line) || line?.getFirstChild() !== text) return null;
  return { text, offset: selection.anchor.offset };
}

/** What a rule finds before the caret, when that is all there is. */
function matchBefore(
  rule: BlockRule,
  content: string,
  offset: number,
  onEnter: boolean
): RegExpMatchArray | null {
  const isWhole = rule.type === 'element';
  // A block that needs its closing line cannot start while typing.
  if (!isWhole && rule.regExpEnd && !('optional' in rule.regExpEnd))
    return null;
  if (isWhole && onEnter && !rule.triggerOnEnter) return null;
  const match = content.match(isWhole ? rule.regExp : rule.regExpStart);
  const end = onEnter || match?.[0].endsWith(' ') ? offset : offset - 1;
  return match?.[0].length === end ? match : null;
}

function $replace(
  rule: BlockRule,
  line: ElementNode,
  text: TextNode,
  offset: number,
  match: RegExpMatchArray
): boolean {
  if (!rule.replace) return false;
  const after = text.getNextSiblings();
  const [mark, rest] = text.splitText(offset);
  const children = rest ? [rest, ...after] : after;
  const done =
    rule.type === 'element'
      ? rule.replace(line, children, match, false)
      : rule.replace(line, children, match, null, null, false);
  if (done === false) return false;
  mark.remove();
  return true;
}

function $runRules(rules: readonly BlockRule[], onEnter: boolean): boolean {
  const place = $laneText();
  const line = place?.text.getParent();
  if (!place || !$isElementNode(line)) return false;
  const { text, offset } = place;
  const content = text.getTextContent();
  if (onEnter ? offset !== content.length : content[offset - 1] !== ' ')
    return false;
  for (const rule of rules) {
    const match = matchBefore(rule, content, offset, onEnter);
    if (match && $replace(rule, line, text, offset, match)) return true;
  }
  return false;
}

const caretIn = (editor: LexicalEditor, state: EditorState) =>
  editor.read(state, () => {
    const selection = $getSelection();
    return $isRangeSelection(selection) && selection.isCollapsed()
      ? { key: selection.anchor.key, offset: selection.anchor.offset }
      : null;
  });

/**
 * `# `, `- ` and the like in a column, a card or a section. Lexical runs these
 * rules at the root and in shadow roots only, and a column is neither.
 */
export function registerLaneShortcuts(
  editor: LexicalEditor,
  transformers: readonly Transformer[]
): () => void {
  const rules = transformers.filter(isBlockRule);
  return mergeRegister(
    editor.registerUpdateListener(
      ({ tags, dirtyLeaves, editorState, prevEditorState }) => {
        if (tags.has(COLLABORATION_TAG) || tags.has(HISTORIC_TAG)) return;
        if (dirtyLeaves.size === 0 || editor.isComposing()) return;
        const caret = caretIn(editor, editorState);
        if (!caret || !dirtyLeaves.has(caret.key)) return;
        const last = caretIn(editor, prevEditorState);
        // One typed character. Pasted text stays what it was.
        const typed =
          tags.has(COMPOSITION_END_TAG) ||
          caret.offset === 1 ||
          (last?.key === caret.key && caret.offset === last.offset + 1);
        if (!typed || !editor.read(editorState, () => $laneText())) return;
        editor.update(() => {
          if (!$getNodeByKey(caret.key)) return;
          if ($runRules(rules, false)) $addUpdateTag(HISTORY_PUSH_TAG);
        });
      }
    ),
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (event?.shiftKey || !$runRules(rules, true)) return false;
        event?.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    )
  );
}

/** Markdown marks while typing, wherever text can stand. */
export const registerTyping = (
  editor: LexicalEditor,
  rules: Transformer[]
): (() => void) => {
  const typing = rules.map(typingTransformer);
  return mergeRegister(
    registerPunctuation(
      editor,
      typing,
      $acceptsBlockShortcut,
      letteredListRule
    ),
    registerMarkdownShortcuts(editor, typing),
    registerLaneShortcuts(editor, typing)
  );
};
