import type { ReactNode } from 'react';
import type { InlineDefinition } from './define-inline.ts';
import { inlineName, inlineText, readInlineData } from './inline-text.ts';
import type { ReaderNode } from './reader-json.ts';
import type { ReaderScope } from './reader-scope.ts';

/** Null for a node of another type. */
export type ReadInline = (
  saved: ReaderNode,
  scope: Pick<ReaderScope, 'options' | 'interactive'>
) => ReactNode;

/** For readers. The attributes bring it back when the HTML is imported. */
export function readInline(
  definition: InlineDefinition,
  saved: ReaderNode,
  { options: { lang = 'en' }, interactive }: Parameters<ReadInline>[1]
): ReactNode {
  const { type, View } = definition;
  if (saved.type !== type) return null;
  const data = readInlineData(definition, saved);
  // Hooks have nothing to run in where the result is an HTML string.
  if (!interactive)
    return (
      <span data-inline={type} data-inline-data={JSON.stringify(data)}>
        {inlineText(definition, data)}
      </span>
    );
  return (
    <span
      data-inline={type}
      role="img"
      aria-label={inlineName(definition, data, lang)}
    >
      <View data={data} lang={lang} />
    </span>
  );
}
