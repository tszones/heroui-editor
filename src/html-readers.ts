import type { DOMConversionMap } from 'lexical';

/**
 * How images and styled blocks are read from HTML. The rules come with the code
 * that pastes, see `block-html-rules.ts` and `image-html-rules.ts`. Lexical
 * asks for its table when an editor starts, so it gets one that looks here when
 * something is read.
 */
export const htmlReaders: {
  footnote?: DOMConversionMap;
  images?: DOMConversionMap;
  looks?: DOMConversionMap;
} = {};

/** `plain` reads a tag for an app that asks Lexical before the rules are there. */
export const readWithRules = (
  rules: keyof typeof htmlReaders,
  tags: readonly string[],
  plain: DOMConversionMap = {}
): DOMConversionMap =>
  Object.fromEntries(
    tags.map((tag) => [
      tag,
      (element: HTMLElement) =>
        (htmlReaders[rules] ?? plain)[tag]?.(element) ?? null,
    ])
  );
