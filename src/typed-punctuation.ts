import { mergeRegister } from '@lexical/utils';
import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  CHECK_LIST,
  HEADING,
  ORDERED_LIST,
  QUOTE,
  UNORDERED_LIST,
  type ElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import {
  $addUpdateTag,
  $getSelection,
  $isBlockContainer,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  BLUR_COMMAND,
  COMMAND_PRIORITY_LOW,
  COMPOSITION_START_TAG,
  COMPOSITION_END_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { isRestoredText } from './editor-history.ts';
import { $closeInline } from './typed-inline.ts';

// Only the prospective marker goes through this map. No document conversion
// rule or user-supplied pattern sees substituted punctuation.
const alternatives: Record<string, string> = {
  '》': '>',
  '。': '.',
  '、': '.',
  '【': '[',
  '】': ']',
  '　': ' ',
};
const marks = /[！-～》。、【】　]/g;
const narrow = (sign: string) =>
  alternatives[sign] ?? String.fromCharCode(sign.charCodeAt(0) - 0xfee0);
const patterns = new Set(
  [HEADING, QUOTE, UNORDERED_LIST, ORDERED_LIST, CHECK_LIST].map(
    (rule) => rule.regExp
  )
);

function $startBlock(
  text: TextNode,
  value: string,
  rules: ElementTransformer[],
  accepts: (parent: LexicalNode | null) => boolean
) {
  const line = text.getParent();
  if (!line || line.getChildrenSize() !== 1 || value.length > 32) return false;
  const marker = /^一、[ 　]$/.test(value)
    ? '一、 '
    : value.replace(marks, narrow);
  if ($isListItemNode(line)) {
    // The bullet already consumed its space. In particular a full-width
    // space need not send KEY_SPACE_COMMAND at all.
    if (!rules.includes(CHECK_LIST)) return false;
    const list = line.getParent();
    const check = /^\[([xX ]?)\] $/.exec(marker);
    if (!check || !$isListNode(list) || list.getListType() !== 'bullet')
      return false;
    list.setListType('check');
    line.setChecked(/x/i.test(check[1]));
    line.clear().selectStart();
    return true;
  }
  if (!$isParagraphNode(line) || !accepts(line.getParent())) return false;
  for (const rule of rules) {
    const match = rule.regExp.exec(marker);
    if (match?.[0] === marker && rule.replace(line, [], match, false) !== false)
      return true;
  }
  return false;
}

/** Track the contiguous range written at this caret, including IME preedit.
 * A closing character alone cannot claim an opener from a saved document. */
export function registerPunctuation(
  editor: LexicalEditor,
  rules: readonly Transformer[],
  accepts: (parent: LexicalNode | null) => boolean = $isBlockContainer,
  numbering?: ElementTransformer
) {
  const blocks = rules.filter(
    (rule): rule is ElementTransformer =>
      rule.type === 'element' && patterns.has(rule.regExp)
  );
  if (numbering && rules.includes(numbering)) blocks.push(numbering);
  let typed: { key: string; start: number; end: number } | undefined;
  return mergeRegister(
    editor.registerCommand(
      BLUR_COMMAND,
      () => {
        typed = undefined;
        return false;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerUpdateListener(
      ({ editorState, prevEditorState, dirtyLeaves, tags }) => {
        if (isRestoredText(tags) || !editor.isEditable()) {
          typed = undefined;
          return;
        }
        const selection = editorState._selection;
        if (!$isRangeSelection(selection)) return;
        const { key, offset } = selection.anchor;
        // Chromium selects a temporary zero-width space at composition start.
        // Its replacement by one Chinese sign has a text length delta of zero.
        if (tags.has(COMPOSITION_START_TAG)) {
          const previous = prevEditorState._selection;
          if ($isRangeSelection(previous) && previous.isCollapsed()) {
            const at =
              previous.anchor.type === 'text' ? previous.anchor.offset : 0;
            if (typed?.key !== key || typed.end !== at)
              typed = { key, start: at, end: at };
          }
          return;
        }
        if (!selection.isCollapsed() || !dirtyLeaves.has(key)) {
          if (
            !editor.isComposing() &&
            (typed?.key !== key ||
              typed.end !== offset ||
              !selection.isCollapsed())
          )
            typed = undefined;
          return;
        }
        const text = editorState._nodeMap.get(key);
        if (!$isTextNode(text)) return;
        const value = text.__text;
        const old = prevEditorState._nodeMap.get(key);
        const before = $isTextNode(old) ? old.__text : '';
        const added = value.length - before.length;
        const composing = editor.isComposing();
        const commit = tags.has(COMPOSITION_END_TAG);
        if (!composing && !commit && added <= 0) {
          if (added < 0) typed = undefined;
          return;
        }
        if (
          typed?.key !== key ||
          (!composing && !commit && typed.end !== offset - added)
        ) {
          const previous = prevEditorState._selection;
          if (!$isRangeSelection(previous) || !previous.isCollapsed()) {
            typed = undefined;
            return;
          }
          typed = { key, start: Math.max(0, offset - added), end: offset };
        }
        typed.end = offset;
        if (composing || !offset) return;
        const last = value[offset - 1];
        const space = last === ' ' || last === '　';
        const start = typed.start;
        if (
          space
            ? start !== 0 || offset !== value.length || offset > 32
            : !'＊＿～〜＝｀·）)*_~=`'.includes(last)
        )
          return;
        if (
          space &&
          !/[！-～》。、【】　]/.test(value) &&
          !value.startsWith('[')
        )
          return;
        editor.update(() => {
          const caret = $getSelection();
          if (
            !$isRangeSelection(caret) ||
            !caret.isCollapsed() ||
            caret.anchor.key !== key ||
            caret.anchor.offset !== offset
          )
            return;
          const node = caret.anchor.getNode();
          if (
            !$isTextNode(node) ||
            !node.isSimpleText() ||
            node.hasFormat('code') ||
            node.getTextContent() !== value ||
            node
              .getParents()
              .some((parent) =>
                ['code', 'link', 'autolink'].includes(parent.getType())
              )
          )
            return;
          if (
            space
              ? $startBlock(node, value, blocks, accepts)
              : $closeInline(node, value, start, offset, rules)
          ) {
            typed = undefined;
            $addUpdateTag(HISTORY_PUSH_TAG);
          }
        });
      }
    )
  );
}
