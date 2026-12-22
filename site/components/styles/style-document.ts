import { $createListItemNode, $createListNode } from '@lexical/list';
import { $createHeadingNode } from '@lexical/rich-text';
import { createCommentThread, proposeEdits } from 'heroui-editor';
import {
  $addUpdateTag,
  $createParagraphNode,
  $createRangeSelection,
  $createTextNode,
  $getRoot,
  $getSelection,
  $setSelection,
  type ElementNode,
  HISTORY_MERGE_TAG,
  type LexicalEditor,
  type RangeSelection,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import type { StageDocument } from '../../lib/component-styles.ts';
import { isPanelStyle, type PanelStyleId } from '../../lib/panel-styles.ts';
import { $addImage, $addLink, preparePanel } from './panel-document.ts';

const text = (value: string) => $createTextNode(value.replace(/[[\]]/g, ''));

function $blockFor(line: string): ElementNode {
  const [, marks, title] = /^(##|###) (.+)/.exec(line) ?? [];
  if (!title) return $createParagraphNode().append(text(line));
  return $createHeadingNode(marks === '##' ? 'h2' : 'h3').append(text(title));
}

/** Menus start from an open `/`, or the `tail` of the text, at the end. */
export function $seedStage(document: StageDocument, open?: string) {
  const { heading, body, checks } = document;
  const blocks: ElementNode[] = [];
  if (heading) blocks.push($createHeadingNode('h1').append(text(heading)));
  for (const line of body) blocks.push($blockFor(line));
  if (checks)
    blocks.push(
      $createListNode('check').append(
        ...checks.map((item, index) =>
          $createListItemNode(index === 0).append(text(item))
        )
      )
    );
  const tail = open && (document.tail ?? open);
  if (tail) blocks.push($createParagraphNode().append($createTextNode(tail)));
  if (blocks.length === 0) blocks.push($createParagraphNode());
  $getRoot()
    .clear()
    .append(...blocks);
  $addLink(document);
  $addImage(document);
}

function $rangeOf(words: string): RangeSelection | null {
  for (const node of $getRoot().getAllTextNodes()) {
    const start = node.getTextContent().indexOf(words);
    if (start < 0) continue;
    const range = $createRangeSelection();
    range.anchor.set(node.getKey(), start, 'text');
    range.focus.set(node.getKey(), start + words.length, 'text');
    return range;
  }
  return null;
}

const selectedWords = ({ heading = '', body }: StageDocument) =>
  [heading, ...body].join('\n').match(/\[([^\]]+)\]/)?.[1];

/**
 * Runs after mounting. A selection inside the seed would be written to the
 * page when the editor attaches, taking it from the editor in use.
 */
export function prepareStage(
  editor: LexicalEditor,
  document: StageDocument,
  mode: 'select' | 'slash' | 'none' | PanelStyleId
) {
  if (isPanelStyle(mode)) return preparePanel(editor, document, mode, $rangeOf);
  const { change, comment } = document;
  editor.update(() => {
    // Neither may move the caret of the editor somebody is using.
    $addUpdateTag(SKIP_DOM_SELECTION_TAG);
    // Undo must not take the sample's own comment and change away.
    $addUpdateTag(HISTORY_MERGE_TAG);
    if (change)
      proposeEdits(editor, [
        { type: 'replace', targetText: change.from, text: change.to },
      ]);
    if (comment)
      createCommentThread(editor, {
        author: comment.author,
        content: comment.text,
        selection: $rangeOf(comment.on),
      });
  });
  if (mode === 'none') return;
  // Adding a comment leaves the caret behind it, also in its own later updates.
  requestAnimationFrame(() => selectWords(editor, document, mode));
}

/** On a narrow sheet the words can start below the visible part. */
function showSelection(editor: LexicalEditor) {
  const key = editor.read(() => $getSelection()?.getNodes()[0]?.getKey());
  const line = key ? editor.getElementByKey(key) : null;
  let scroller = line?.parentElement;
  while (scroller && scroller.scrollHeight <= scroller.clientHeight + 1) {
    if (scroller.matches('.style-stage')) return;
    scroller = scroller.parentElement;
  }
  if (!line || !scroller) return;
  const box = scroller.getBoundingClientRect();
  const { top, bottom } = line.getBoundingClientRect();
  if (bottom > box.bottom)
    scroller.scrollTop += (top + bottom - box.top - box.bottom) / 2;
}

function selectWords(
  editor: LexicalEditor,
  document: StageDocument,
  mode: 'select' | 'slash'
) {
  editor.update(
    () => {
      $addUpdateTag(SKIP_DOM_SELECTION_TAG);
      const words = selectedWords(document);
      if (mode === 'slash') $getRoot().getLastDescendant()?.selectEnd();
      else if (words) $setSelection($rangeOf(words));
    },
    { onUpdate: () => showSelection(editor) }
  );
}
