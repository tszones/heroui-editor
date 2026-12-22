import type { ReactNode } from 'react';
import { BlockBoundary } from './block-boundary.tsx';
import { blockText, readBlockData } from './block-data.ts';
import { blockMarkup } from './block-html.tsx';
import type { BlockDefinition } from './define-block.ts';
import type { ReaderNode } from './reader-json.ts';
import type { Render } from './reader-scope.ts';

/** Set while a document is read, so every step after it knows the block. */
const definitionKey = Symbol('definition');
type Marked = ReaderNode & { [definitionKey]?: BlockDefinition };

export function markDefined(
  nodes: ReaderNode[],
  definitions: readonly BlockDefinition[]
): void {
  const byType = new Map(definitions.map((item) => [item.type, item]));
  const visit = (list: ReaderNode[]) => {
    for (const node of list) {
      const definition = byType.get(node.type);
      if (definition) (node as Marked)[definitionKey] = definition;
      if (node.children) visit(node.children);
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

/** The same view as in the editor, or `toHtml` where nothing can be pressed. */
export const renderDefined: Render = ({ node, children, scope }): ReactNode => {
  const definition = definitionIn(node);
  if (!definition) return null;
  const data = readBlockData(definition, node);
  const holdsText = (definition.content ?? 'none') !== 'none';
  if (!scope.interactive)
    return blockMarkup(definition, data, holdsText ? children : null);
  const { View, className, type } = definition;
  const inner = holdsText ? (
    <div data-block-content="">{children}</div>
  ) : undefined;
  const text = blockText(definition, data, '');
  return (
    <div
      className={className ?? 'relative my-4 first:mt-0 last:mb-0'}
      data-block={type}
    >
      <BlockBoundary
        data={data}
        lang={scope.options.lang}
        fallback={
          <>
            {text ? <p>{text}</p> : null}
            {inner}
          </>
        }
      >
        <View
          data={data}
          update={ignore}
          remove={ignore}
          isEditable={false}
          isSelected={false}
        >
          {inner}
        </View>
      </BlockBoundary>
    </div>
  );
};
