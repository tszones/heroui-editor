import type { ReactElement, ReactNode } from 'react';
import { blockText, safely } from './block-data.ts';
import type { BlockDefinition } from './define-block.ts';

/**
 * A block in exported HTML. The attributes bring it back without loss when the
 * HTML is imported again; everything inside is for other programs.
 */
export function blockMarkup(
  definition: BlockDefinition,
  data: object,
  content: ReactNode
): ReactElement {
  const { type, toHtml } = definition;
  const inner =
    content === null ? null : <div data-block-content="">{content}</div>;
  const plain = () => {
    const text = blockText(definition, data, '');
    return (
      <>
        {text ? <p>{text}</p> : null}
        {inner}
      </>
    );
  };
  const own = toHtml
    ? safely<ReactNode>(
        definition,
        () => toHtml({ data, children: inner }),
        undefined
      )
    : undefined;
  return (
    <div data-block={type} data-block-data={JSON.stringify(data)}>
      {own === undefined ? plain() : own}
    </div>
  );
}
