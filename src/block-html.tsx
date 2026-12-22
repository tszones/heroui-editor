import type { ReactElement, ReactNode } from 'react';
import { blockText, contentClass, safely } from './block-data.ts';
import { type ItemPlace, noPlace } from './block-owner.ts';
import type { BlockDefinition, BlockParts } from './define-block.ts';
import { elementsToHtml } from './reader-html.ts';

/** Stands where the code of a block failed. The saved fields stay as they are. */
export const FailedBlock = ({ name, text }: { name: string; text: string }) => (
  <p className="rounded-lg bg-default px-3 py-2 text-sm text-muted">
    {text.replace('{block}', () => name)}
  </p>
);

/**
 * The title and the rest of a block with a `title`. The clipboard asks before
 * there is any text, so an empty list stands for both.
 */
export function partsOf(
  { title }: BlockDefinition,
  content: ReactNode
): BlockParts | undefined {
  if (!title || !Array.isArray(content)) return undefined;
  if (content.length === 0) return { title: [], body: [] };
  const [first, ...rest] = content;
  return { title: first, body: rest.length > 0 ? rest : undefined };
}

/**
 * A block in exported HTML. The attributes bring it back without loss when the
 * HTML is imported again; everything inside is for other programs.
 */
export function blockMarkup(
  definition: BlockDefinition,
  data: object,
  content: ReactNode,
  place: ItemPlace = noPlace,
  notice?: ReactNode
): ReactElement {
  const { type, toHtml } = definition;
  const className = contentClass(definition, data, place.parentData);
  const body = (text: ReactNode) => (
    <div data-block-content="" className={className}>
      {text}
    </div>
  );
  const inner = content === null ? null : body(content);
  const own = partsOf(definition, content);
  const parts = own && {
    title: <div data-block-title="">{own.title}</div>,
    body: own.body && body(own.body),
  };
  const plain = () => {
    const text = blockText(definition, data, '');
    return (
      <>
        {toHtml ? notice : null}
        {text ? <p>{text}</p> : null}
        {inner}
      </>
    );
  };
  const markup = toHtml
    ? safely<ReactNode>(
        definition,
        () => {
          // Components in the markup run later, where nothing catches them.
          const empty = parts && { title: null, body: parts.body && <div /> };
          elementsToHtml(
            toHtml({ data, children: null, parts: empty, ...place })
          );
          return toHtml({ data, children: inner, parts, ...place });
        },
        undefined
      )
    : undefined;
  return (
    <div data-block={type} data-block-data={JSON.stringify(data)}>
      {markup === undefined ? plain() : markup}
    </div>
  );
}
