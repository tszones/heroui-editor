import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type MultilineElementTransformer,
} from '@lexical/markdown';
import { $readBlockLook } from './block-style-state.ts';
import {
  $createCalloutNode,
  $isCalloutNode,
  CalloutNode,
} from './callout-node.ts';
import type { CalloutTone } from './callout-tones.ts';
import { markdownTransformers } from './markdown-transformers.ts';

/** GitHub's alert names. Neutral has none of its own and reads as a note. */
const alertOf: Record<CalloutTone, string> = {
  info: 'NOTE',
  success: 'TIP',
  warning: 'WARNING',
  danger: 'CAUTION',
  neutral: 'NOTE',
};
const toneOf: Record<string, CalloutTone> = {
  note: 'info',
  tip: 'success',
  important: 'info',
  warning: 'warning',
  caution: 'danger',
};

const quoted = /^\s{0,3}>\s?/;

/** Callouts are GitHub alerts: `> [!NOTE]` and quoted lines below it. */
export const calloutTransformer: MultilineElementTransformer = {
  type: 'multiline-element',
  dependencies: [CalloutNode],
  regExpStart: /^\s{0,3}>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i,
  replace: () => false,
  handleImportAfterStartMatch({ lines, rootNode, startMatch, startLineIndex }) {
    let end = startLineIndex;
    while (end + 1 < lines.length && quoted.test(lines[end + 1])) end++;
    const callout = $createCalloutNode(toneOf[startMatch[1].toLowerCase()]);
    rootNode.append(callout);
    $convertFromMarkdownString(
      lines
        .slice(startLineIndex + 1, end + 1)
        .map((line) => line.replace(quoted, ''))
        .join('\n'),
      markdownTransformers,
      callout
    );
    return [true, end];
  },
  export(node) {
    if (!$isCalloutNode(node)) return null;
    const { caption } = $readBlockLook(node);
    const text = $convertToMarkdownString(markdownTransformers, node).trim();
    const body = caption ? `**${caption}**\n\n${text}` : text;
    return [`[!${alertOf[node.getTone()]}]`, ...body.split('\n')]
      .map((line) => (line ? `> ${line}` : '>'))
      .join('\n');
  },
};
