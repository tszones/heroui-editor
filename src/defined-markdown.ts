import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type ElementTransformer,
  type MultilineElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import {
  $createParagraphNode,
  $isElementNode,
  $isParagraphNode,
  $isTextNode,
  type ElementNode,
  type LexicalEditor,
} from 'lexical';
import { parseBlockData, safely } from './block-data.ts';
import { $isEntering } from './block-enter.ts';
import { $dataOf, $isDefinedNode, definedBlocks } from './block-node.ts';
import { $createDefinedBlock, nodeClassOf } from './block-node-class.tsx';
import type { BlockDefinition } from './define-block.ts';
import type { ContentsParts } from './define-contents.ts';
import { $markdownRules, rememberRules, rulesOf } from './markdown-rules.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import { nodeBlocks } from './node-blocks.ts';

const isPlain = ({ content }: BlockDefinition) =>
  (content ?? 'none') === 'none';

/** Accepts the pattern with or without its own `^` and `$`. */
function lineOf(pattern: RegExp): RegExp {
  const source = pattern.source.replace(/^\^/, '').replace(/(?<!\\)\$$/, '');
  return new RegExp(`^(?:${source})\\s?$`, pattern.flags.replace(/[gy]/g, ''));
}

/** True when more words could still belong to the match: `EVENT: Team` … */
const canGoOn = (line: RegExp, text: string): boolean =>
  ['a', '1'].some((next) => line.test(`${text.trimEnd()} ${next}`));

/** `fromText`: the same rule for typing, pasting and importing. */
function lineRule(definition: BlockDefinition): ElementTransformer | null {
  const { fromText } = definition;
  if (!fromText) return null;
  return {
    type: 'element',
    dependencies: [nodeClassOf(definition)],
    regExp: lineOf(fromText.pattern),
    triggerOnEnter: true,
    export: () => null,
    replace(line, rest, found, isImport) {
      const pattern = lineOf(fromText.pattern);
      if (!isImport && !$isEntering() && canGoOn(pattern, found[0]))
        return false;
      const match: RegExpMatchArray | null = found[0].trimEnd().match(pattern);
      const hasMore = rest.some((node) => node.getTextContent().trim() !== '');
      const data =
        hasMore || !match
          ? null
          : safely(definition, () => fromText.read(match), null);
      if (!data) {
        // Lexical took the text out before it asked, and leaves it out.
        const [text] = rest;
        if (isImport && $isTextNode(text)) text.setTextContent(found[0]);
        return false;
      }
      const block = $createDefinedBlock(definition, data);
      line.replace(block);
      if (isImport) return;
      if ($isElementNode(block)) block.selectStart();
      else {
        const after = block.getNextSibling();
        const next =
          $isParagraphNode(after) && after.isEmpty()
            ? after
            : $createParagraphNode();
        if (!next.isAttached()) block.insertAfter(next);
        next.select();
      }
    },
  };
}

/** `text` holds one paragraph, so the lines of several become one. */
function $fillText(node: ElementNode, source: string): void {
  const holder = $createParagraphNode();
  $convertFromMarkdownString(source, $markdownRules(), holder);
  for (const child of holder.getChildren())
    node.append(...($isElementNode(child) ? child.getChildren() : [child]));
}

/** Colons around a block with text: one more than any block inside it uses. */
function fenceOf(content: string): string {
  const inner = Array.from(
    content.matchAll(/^\s*(:{3,})/gm),
    ([, { length }]) => length + 1
  );
  return ':'.repeat(Math.max(3, ...inner));
}

/**
 * The form without a syntax of its own: `::poll{"question":"…"}`, or with text
 * `:::note{"tone":"info"}`, the text, and `:::`.
 */
function directiveRule(
  definition: BlockDefinition
): MultilineElementTransformer {
  const klass = nodeClassOf(definition);
  const plain = isPlain(definition);
  const colons = plain ? '(::)' : '(:{3,})';
  return {
    type: 'multiline-element',
    dependencies: [klass],
    regExpStart: new RegExp(`^${colons}${definition.type}(\\{.*\\})\\s*$`, 's'),
    replace: () => false,
    handleImportAfterStartMatch({
      lines,
      rootNode,
      startMatch,
      startLineIndex,
    }) {
      const [, fence, source] = startMatch;
      const data = parseBlockData(source);
      if (!data) return null;
      const node = klass.create(data);
      if (!$isElementNode(node)) {
        rootNode.append(node);
        return [true, startLineIndex];
      }
      const end = lines.findIndex(
        (line, index) => index > startLineIndex && line.trim() === fence
      );
      if (end < 0) return null;
      const content = lines.slice(startLineIndex + 1, end).join('\n');
      rootNode.append(node);
      if (definition.content === 'text') $fillText(node, content);
      else $convertFromMarkdownString(content, $markdownRules(), node);
      return [true, end];
    },
    export(node, traverse) {
      if (!(node instanceof klass) || !$isDefinedNode(node)) return null;
      const data = $dataOf(node);
      const { toMarkdown } = definition;
      const content = $isElementNode(node)
        ? (definition.content === 'text'
            ? traverse(node)
            : $convertToMarkdownString($markdownRules(), node)
          ).trim()
        : '';
      const written =
        toMarkdown && safely(definition, () => toMarkdown(data, content), null);
      if (typeof written === 'string')
        return plain ? written.replace(/\s*\n\s*/g, ' ') : written.trim();
      const head = `${definition.type}${JSON.stringify(data)}`;
      if (!$isElementNode(node)) return `::${head}`;
      const fence = fenceOf(content);
      return [`${fence}${head}`, content, fence].join('\n');
    },
  };
}

/** Markdown rules of one editor: the built-in ones and those of its blocks. */
export function markdownRules(editor: LexicalEditor): Transformer[] {
  const current = rulesOf(editor);
  if (current) return current;
  const own = definedBlocks(editor).flatMap((definition): Transformer[] => {
    const { rule } = definition as Partial<ContentsParts>;
    if (rule) return [rule(nodeClassOf(definition))];
    const line = lineRule(definition);
    const directive = directiveRule(definition);
    return line ? [directive, line] : [directive];
  });
  const nodes = nodeBlocks(editor).flatMap(({ markdown = [] }) => markdown);
  const rules = [...own, ...nodes, ...markdownTransformers];
  rememberRules(editor, rules);
  return rules;
}

/** True when a line of the text could be one of the editor's own blocks. */
export function mentionsBlock(editor: LexicalEditor, text: string): boolean {
  const blocks = definedBlocks(editor);
  if (blocks.length === 0) return false;
  if (/^(?::{2,}[a-z]|<!-- toc\b)/m.test(text)) return true;
  const patterns = blocks.flatMap(({ fromText }) =>
    fromText ? [lineOf(fromText.pattern)] : []
  );
  return text
    .split('\n')
    .some((line) => patterns.some((pattern) => pattern.test(line)));
}
