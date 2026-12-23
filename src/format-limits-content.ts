import { $isLinkNode, AutoLinkNode, LinkNode } from '@lexical/link';
import { $isListItemNode, $isListNode, ListNode } from '@lexical/list';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import { mergeRegister } from '@lexical/utils';
import {
  $isElementNode,
  $isTextNode,
  type ElementNode,
  type Klass,
  type LexicalEditor,
  ParagraphNode,
  TEXT_TYPE_TO_FORMAT,
  TextNode,
} from 'lexical';
import {
  type FormatId,
  hasFormatLimits,
  isFormatAllowed,
  isFormatId,
} from './format-access.ts';
import {
  $columnAlignment,
  registerLayoutLimits,
} from './format-limits-layout.ts';
import { $getListNumbering } from './list-numbering-commands.ts';
import { $setListNumbering } from './list-numbering-set.ts';
import { $isKept, $savedNode, isOpening } from './node-before.ts';
import { PullQuoteNode } from './pull-quote-node.ts';

const styleFormats: Record<string, FormatId> = {
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  color: 'color',
  'background-color': 'backgroundColor',
};

/** The bits of the text formats that may be used. */
function allowedBits(editor: LexicalEditor): number {
  return Object.entries(TEXT_TYPE_TO_FORMAT).reduce(
    (bits, [type, bit]) =>
      isFormatId(type) && isFormatAllowed(editor, type) ? bits | bit : bits,
    0
  );
}

function allowedStyle(editor: LexicalEditor, style: string): string {
  if (!style) return style;
  const kept = style.split(/;(?![^(]*\))/).filter((declaration) => {
    const id = styleFormats[declaration.split(':')[0].trim().toLowerCase()];
    return id !== undefined && isFormatAllowed(editor, id);
  });
  return kept.length ? `${kept.map((entry) => entry.trim()).join('; ')};` : '';
}

/**
 * The text had the format before this edit. Enter in the middle of a run makes
 * a new node, so words that were part of such a run count as well.
 */
function $hadFormat(editor: LexicalEditor, node: TextNode): boolean {
  const format = node.getFormat();
  const style = node.getStyle();
  const text = node.getTextContent();
  const state = editor.getEditorState();
  return state.read(() =>
    [...state._nodeMap.values()].some(
      (before) =>
        $isTextNode(before) &&
        before.getFormat() === format &&
        before.getStyle() === style &&
        (before.is(node) || before.getTextContent().includes(text))
    )
  );
}

function $limitText(editor: LexicalEditor, node: TextNode) {
  const format = node.getFormat() & allowedBits(editor);
  const style = allowedStyle(editor, node.getStyle());
  if (format === node.getFormat() && style === node.getStyle()) return;
  if (isOpening(editor) || $hadFormat(editor, node)) return;
  node.setFormat(format).setStyle(style);
}

function $limitAlignment(editor: LexicalEditor, node: ElementNode) {
  if (isFormatAllowed(editor, 'alignment')) return;
  const alignment = node.getFormatType();
  const column = isFormatAllowed(editor, 'tableLayout')
    ? ''
    : $columnAlignment(node);
  if (alignment === column) return;
  const before = $savedNode(editor, node, (saved) =>
    $isElementNode(saved) ? saved.getFormatType() : ''
  );
  if (before !== alignment) node.setFormat(column);
}

function $limitElement(editor: LexicalEditor, node: ElementNode) {
  $limitAlignment(editor, node);
  if ($isListNode(node) || $isListItemNode(node)) return;
  const indent = node.getIndent();
  if (indent > 0 && !isFormatAllowed(editor, 'indent')) {
    const before = $savedNode(editor, node, (saved) =>
      $isElementNode(saved) ? saved.getIndent() : 0
    );
    if (indent > (before ?? 0)) node.setIndent(before ?? 0);
  }
}

/** An empty paragraph remembers the format of the next word. */
function $limitTyping(editor: LexicalEditor, node: ParagraphNode) {
  const format = node.getTextFormat() & allowedBits(editor);
  const style = allowedStyle(editor, node.getTextStyle());
  if (isOpening(editor)) return;
  if (format !== node.getTextFormat()) node.setTextFormat(format);
  if (style !== node.getTextStyle()) node.setTextStyle(style);
}

function $limitNumbering(editor: LexicalEditor, node: ListNode) {
  if (isFormatAllowed(editor, 'listNumbering')) return;
  const { style, continued } = $getListNumbering(node);
  if (style === '1' && !continued) return;
  const before = $savedNode(editor, node, (saved) =>
    $isListNode(saved) ? $getListNumbering(saved) : null
  );
  if (before?.style === style && before.continued === continued) return;
  // A list that went on counting keeps the number it had reached.
  $setListNumbering(node, { style: '1', start: node.getStart() });
}

function $limitLink(editor: LexicalEditor, node: LinkNode) {
  if (isFormatAllowed(editor, 'link') || $isKept(editor, node)) return;
  for (const child of node.getChildren()) node.insertBefore(child);
  node.remove();
}

const elements: Klass<ElementNode>[] = [
  ParagraphNode,
  HeadingNode,
  QuoteNode,
  PullQuoteNode,
];

/**
 * Takes away formats the host did not allow as they arrive, whether by typing,
 * pasting or code. What a document already had stays, so a shorter list never
 * rewrites saved content. Loads with the paste, which waits for it.
 */
export function registerFormatLimits(editor: LexicalEditor): () => void {
  if (!hasFormatLimits(editor)) return () => undefined;
  return mergeRegister(
    registerLayoutLimits(editor),
    editor.registerNodeTransform(TextNode, (node) => $limitText(editor, node)),
    editor.registerNodeTransform(ParagraphNode, (node) =>
      $limitTyping(editor, node)
    ),
    ...[LinkNode, AutoLinkNode]
      .filter((klass) => editor.hasNodes([klass]))
      .map((klass) =>
        editor.registerNodeTransform(klass, (node) => {
          if ($isLinkNode(node)) $limitLink(editor, node);
        })
      ),
    ...[...elements, ListNode]
      .filter((klass) => editor.hasNodes([klass]))
      .map((klass) =>
        editor.registerNodeTransform(klass, (node) => {
          if (isOpening(editor)) return;
          $limitElement(editor, node);
          if ($isListNode(node)) $limitNumbering(editor, node);
        })
      )
  );
}
