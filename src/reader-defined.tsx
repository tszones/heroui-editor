import type { ReactNode } from 'react';
import { showsFields } from './block-blank.ts';
import { BlockBoundary } from './block-boundary.tsx';
import { blockText, contentClass, readBlockData } from './block-data.ts';
import { blockMarkup, partsOf } from './block-html.tsx';
import { type ItemPlace, noPlace, ownerOf } from './block-owner.ts';
import { GuardedView } from './block-view.tsx';
import type { BlockDefinition } from './define-block.ts';
import { FailedBlock } from './failed-block.tsx';
import { localizedText } from './localized-text.ts';
import type { ReaderNode } from './reader-json.ts';
import type { Render } from './reader-scope.ts';

/** Set while a document is read, so every step after it knows the block. */
const definitionKey = Symbol('definition');
type Marked = ReaderNode & { [definitionKey]?: BlockDefinition };

/** The same as `$isBlankItem`, for a saved document. */
function hasContent(node: ReaderNode): boolean {
  const { type, text, children } = node;
  if (children) {
    if (children.some(hasContent)) return true;
    const definition = definitionIn(node);
    return (
      !!definition && showsFields(definition, readBlockData(definition, node))
    );
  }
  if (type === 'linebreak' || type === 'tab') return false;
  return typeof text !== 'string' || text.trim() !== '';
}

export function markDefined(
  nodes: ReaderNode[],
  definitions: readonly BlockDefinition[]
): void {
  const byType = new Map(definitions.map((item) => [item.type, item]));
  const isWritten = (node: ReaderNode) =>
    !ownerOf(definitionIn(node)) || hasContent(node);
  const visit = (list: ReaderNode[]) => {
    for (const node of list) {
      const definition = byType.get(node.type);
      if (definition) (node as Marked)[definitionKey] = definition;
      if (!node.children) continue;
      visit(node.children);
      // Items nobody wrote are for writers.
      if (definition?.item) node.children = node.children.filter(isWritten);
    }
  };
  visit(nodes);
}

export const definitionIn = (node: ReaderNode): BlockDefinition | undefined =>
  (node as Marked)[definitionKey];

export const definedText = (
  definition: BlockDefinition,
  node: ReaderNode,
  content: string
): string => blockText(definition, readBlockData(definition, node), content);

const ignore = () => {};

const fieldsOf = (definition: BlockDefinition, node: ReaderNode) =>
  readBlockData(definition, node) as Record<string, unknown>;

/** What `index` and `count` of a view are. */
function placeIn(
  definition: BlockDefinition,
  node: ReaderNode,
  parent: ReaderNode,
  index: number
): ItemPlace {
  const { item } = definition;
  const count = (item ? node : parent).children?.length ?? 0;
  if (item) {
    const itemsData = (node.children ?? []).map((own) => fieldsOf(item, own));
    return { ...noPlace, count, itemsData };
  }
  const around = definitionIn(parent);
  if (around?.item !== definition) return noPlace;
  return { ...noPlace, index, count, parentData: fieldsOf(around, parent) };
}

/** The same view as in the editor, or `toHtml` where nothing can be pressed. */
export const renderDefined: Render = ({
  node,
  parent,
  index,
  children,
  scope,
}): ReactNode => {
  const definition = definitionIn(node);
  if (!definition) return null;
  const data = readBlockData(definition, node);
  const holdsText = (definition.content ?? 'none') !== 'none';
  const place = placeIn(definition, node, parent, index);
  const { lang } = scope.options;
  const { className, label, type } = definition;
  const notice = (
    <FailedBlock
      name={localizedText(label, lang ?? 'en')}
      text={scope.messages.blockStyles.failed}
    />
  );
  if (!scope.interactive)
    return blockMarkup(
      definition,
      data,
      holdsText ? children : null,
      place,
      notice
    );
  const inner = holdsText ? (
    <div
      data-block-content=""
      className={contentClass(definition, data, place.parentData)}
    >
      {children}
    </div>
  ) : undefined;
  const text = blockText(definition, data, '');
  const rest = (
    <>
      {text ? <p>{text}</p> : null}
      {inner}
    </>
  );
  return (
    <div
      className={className ?? 'relative my-4 first:mt-0 last:mb-0'}
      data-block={type}
    >
      <BlockBoundary
        data={data}
        lang={lang}
        isReader
        notice={notice}
        rest={rest}
      >
        <GuardedView
          definition={definition}
          instead={
            <>
              {notice}
              {rest}
            </>
          }
          data={data}
          update={ignore}
          remove={ignore}
          isEditable={false}
          isSelected={false}
          parts={partsOf(definition, children)}
          addItem={ignore}
          addItems={ignore}
          {...place}
        >
          {inner}
        </GuardedView>
      </BlockBoundary>
    </div>
  );
};
