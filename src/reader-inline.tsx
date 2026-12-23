import type { ReactNode } from 'react';
import { rubyLanguage } from './annotations.ts';
import { cn } from './cn.ts';
import { stringOf } from './reader-json.ts';
import type { Render, RenderInput } from './reader-scope.ts';
import { textStyle } from './reader-style.ts';
import { editorTheme } from './theme.ts';
import { normalizeUrl } from './url-policy.ts';

/** Lexical's stored text format bits, in the order its classes are added. */
export const textFormatBits = {
  bold: 1,
  code: 16,
  highlight: 128,
  italic: 2,
  strikethrough: 4,
  subscript: 32,
  superscript: 64,
  underline: 8,
} as const;

function formatClass(format: number): string {
  const theme = editorTheme.text ?? {};
  const both = textFormatBits.underline | textFormatBits.strikethrough;
  const joined = (format & both) === both;
  return cn(
    joined && theme.underlineStrikethrough,
    ...Object.entries(textFormatBits).map(
      ([name, bit]) =>
        (format & bit) !== 0 &&
        !(joined && (bit & both) !== 0) &&
        theme[name as keyof typeof textFormatBits]
    )
  );
}

function outerTag(format: number) {
  if (format & textFormatBits.code) return 'code';
  if (format & textFormatBits.highlight) return 'mark';
  if (format & textFormatBits.subscript) return 'sub';
  if (format & textFormatBits.superscript) return 'sup';
  return null;
}

function innerTag(format: number) {
  if (format & textFormatBits.bold) return 'strong';
  if (format & textFormatBits.italic) return 'em';
  return 'span';
}

/** Same tags and classes as Lexical's TextNode, without empty spans. */
export function renderText({ node }: RenderInput): ReactNode {
  const text = stringOf(node.text);
  const format = typeof node.format === 'number' ? node.format : 0;
  const style = textStyle(node.style);
  if (!format && !style) return text;
  const Outer = outerTag(format);
  const Inner = innerTag(format);
  const className = formatClass(format) || undefined;
  if (!Outer)
    return (
      <Inner className={className} style={style}>
        {text}
      </Inner>
    );
  return (
    <Outer style={style}>
      <Inner className={className}>{text}</Inner>
    </Outer>
  );
}

export const renderCodeText: Render = ({ node }) => {
  const type = stringOf(node.highlightType);
  const colors = editorTheme.codeHighlight ?? {};
  const className = Object.hasOwn(colors, type) ? colors[type] : undefined;
  const text = stringOf(node.text);
  return className ? <span className={className}>{text}</span> : text;
};

/** A link whose address is not allowed keeps its text and loses the link. */
export const renderLink: Render = ({ node, children }) => {
  const href = node.isUnlinked === true ? '' : normalizeUrl(stringOf(node.url));
  if (!href) return children;
  const blank = node.target === '_blank';
  return (
    <a
      href={href}
      target={blank ? '_blank' : undefined}
      rel="noopener noreferrer"
      title={stringOf(node.title) || undefined}
      className={editorTheme.link}
    >
      {children}
    </a>
  );
};

export const renderRuby: Render = ({ node }) => {
  const text = stringOf(node.text);
  const reading = stringOf(node.reading);
  if (!text || !reading) return text;
  return (
    <ruby lang={rubyLanguage(reading)}>
      {text}
      <rt>{reading}</rt>
    </ruby>
  );
};
