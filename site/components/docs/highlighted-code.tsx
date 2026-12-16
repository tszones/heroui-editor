import { type CSSProperties, Fragment } from 'react';

import type { ExampleSource } from '../../lib/example-types.ts';

/** React text nodes keep highlighted example source escaped by construction. */
export function HighlightedCode({ lines }: Pick<ExampleSource, 'lines'>) {
  return (
    <pre className="shiki">
      <code>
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
      </code>
    </pre>
  );
}
