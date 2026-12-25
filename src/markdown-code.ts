import {
  CODE,
  type MultilineElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import { $isParagraphNode } from 'lexical';

const regExpStart = /^([ \t]*`{3,})(?=[^`]*(?:`{3,})?$)([\w-]+)?[ \t]?/;
const spacedFence = /^([ \t]*`{3,})[ \t]+([\w-][^`]*)$/;

/**
 * Code blocks, except where a line only starts with inline code. In
 * ``` a `` b ``` more text ``` the backticks are not a fence, because nothing
 * after an opening fence may hold a backtick. Read as one, it would take the
 * rest of the document into a code block. A whole block on one line stays.
 */
export const codeTransformer: MultilineElementTransformer = {
  ...CODE,
  regExpStart,
  handleImportAfterStartMatch(found) {
    const { lines, startLineIndex } = found;
    const [, fence, info] = spacedFence.exec(lines[startLineIndex]) ?? [];
    const read = CODE.handleImportAfterStartMatch;
    if (!info) return read?.(found);
    // ``` yaml, with a space, names the language as well.
    const closed = [...lines];
    closed[startLineIndex] = fence + info;
    const startMatch = regExpStart.exec(closed[startLineIndex]);
    return read?.(startMatch ? { ...found, lines: closed, startMatch } : found);
  },
};

// Paragraphs already handled their confirmation before the lazy rules loaded.
// Preserve Lexical's original backtick behavior in other block types.
const otherBlocks: MultilineElementTransformer = {
  ...codeTransformer,
  replace(line, ...args) {
    if ($isParagraphNode(line)) return false;
    return codeTransformer.replace(line, ...args);
  },
};

export const typingTransformer = (rule: Transformer) =>
  rule === codeTransformer ? otherBlocks : rule;
