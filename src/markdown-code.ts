import { CODE, type MultilineElementTransformer } from '@lexical/markdown';

/**
 * Code blocks, except where a line only starts with inline code. In
 * ``` a `` b ``` more text ``` the backticks are not a fence, because nothing
 * after an opening fence may hold a backtick. Read as one, it would take the
 * rest of the document into a code block. A whole block on one line stays.
 */
export const codeTransformer: MultilineElementTransformer = {
  ...CODE,
  regExpStart: /^([ \t]*`{3,})(?=[^`]*(?:`{3,})?$)([\w-]+)?[ \t]?/,
};
