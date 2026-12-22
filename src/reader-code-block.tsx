import type { ReactNode } from 'react';
import { codeClasses } from './block-classes.ts';
import { cn } from './cn.ts';
import { codeLanguageLabel } from './code-languages.ts';
import { CopyCodeButton } from './reader-copy-button.tsx';
import { type ReaderNode, stringOf } from './reader-json.ts';
import type { ReaderScope, Render } from './reader-scope.ts';
import { captionOf } from './reader-styled-blocks.tsx';
import { nodeText } from './reader-text-content.ts';
import { editorTheme } from './theme.ts';

/** The editor saves token types with the text. Other sources may not. */
export const isHighlighted = (node: ReaderNode): boolean =>
  node.children?.some((child) => typeof child.highlightType === 'string') ===
  true;

function highlighted(node: ReaderNode, scope: ReaderScope): ReactNode {
  const language = stringOf(node.language);
  const { highlight } = scope.options;
  if (!highlight || !language || isHighlighted(node)) return null;
  const tokens = highlight(nodeText(node), language);
  if (!tokens) return null;
  const colors = editorTheme.codeHighlight ?? {};
  return tokens.map(({ text, type = '' }, index) =>
    Object.hasOwn(colors, type) ? (
      <span key={index} className={colors[type]}>
        {text}
      </span>
    ) : (
      text
    )
  );
}

export const renderCode: Render = ({ node, children, scope }) => {
  const { options, messages } = scope;
  const language = stringOf(node.language);
  const Diagram = options.diagram;
  const source = nodeText(node);
  const caption = captionOf(node);
  return (
    <div
      className={cn(
        editorTheme.code,
        options.codeBlockWrap === false &&
          'whitespace-pre! [overflow-wrap:normal]!'
      )}
      data-reader-code
    >
      <div className={codeClasses.header}>
        <span className={codeClasses.language}>
          {language ? codeLanguageLabel(language) : messages.commands.plainText}
        </span>
        {caption ? (
          <span className="me-auto min-w-0 truncate">{caption}</span>
        ) : null}
        {scope.interactive ? <CopyCodeButton {...messages.code} /> : null}
      </div>
      <pre className="m-0 [font:inherit] [white-space:inherit]">
        <code
          className="[font:inherit]"
          data-language={language || undefined}
          dir="ltr"
        >
          {highlighted(node, scope) ?? children}
          {/* A last empty line has no height without a character after it. */}
          {!source || source.endsWith('\n') ? <br /> : null}
        </code>
      </pre>
      {Diagram && scope.interactive && language === 'mermaid' ? (
        <Diagram
          source={source}
          label={messages.commands.diagram}
          errorLabel={messages.commands.diagramError}
        />
      ) : null}
    </div>
  );
};
