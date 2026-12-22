import type { ComponentPropsWithoutRef, CSSProperties } from 'react';
import { Fragment } from 'react';
import { cn } from '../../lib/cn.ts';

import type { ExampleSource } from '../../lib/example-types.ts';

/** Token spans keep build-time highlighted source escaped by construction. */
export function HighlightedCodeContent({
  lines,
}: Pick<ExampleSource, 'lines'>) {
  return (
    <>
      {lines.map((line) => (
        <Fragment key={line.number}>
          <span className="line">
            {line.tokens.map((token) => (
              <span
                key={token.offset}
                style={
                  {
                    '--shiki-light': token.light,
                    '--shiki-dark': token.dark,
                  } as CSSProperties
                }
              >
                {token.content}
              </span>
            ))}
          </span>
          {'\n'}
        </Fragment>
      ))}
    </>
  );
}

export function HighlightedCode({
  lines,
  className,
  ...props
}: Pick<ExampleSource, 'lines'> &
  Omit<ComponentPropsWithoutRef<'pre'>, 'children'>) {
  return (
    <pre className={cn('shiki', className)} {...props}>
      <code>
        <HighlightedCodeContent lines={lines} />
      </code>
    </pre>
  );
}
