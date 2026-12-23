import {
  type AnyLexicalExtension,
  configExtension,
  defineExtension,
} from 'lexical';
import { useMemo } from 'react';
import type { BlockId } from './block-access.ts';
import { blockFailures, withBlockFailures } from './block-failure.tsx';
import { blockLimitsExtension } from './block-limits.ts';
import { builtInTypes } from './built-in-types.ts';
import { commandExtension } from './defined-commands.tsx';
import { definedExtension } from './defined-extension.ts';
import type { EditorProps } from './editor-config.ts';
import type { sortExtensions } from './extension-list.ts';
import type { FormatId } from './format-access.ts';
import { formatLimitsExtension } from './format-limits.ts';
import { isSameNode, useSameList } from './same-list.ts';

const noNodes: NonNullable<EditorProps['nodes']> = [];

const split = <Id extends string>(list: string | undefined) =>
  list?.split(' ').filter(Boolean) as Id[] | undefined;

/** Adds what the host passes to the editor's own extension. */
export function useHostExtension(
  base: AnyLexicalExtension,
  passed: EditorProps['nodes'],
  { blocks, formats }: Pick<EditorProps, 'blocks' | 'formats'>,
  own: ReturnType<typeof sortExtensions>
): AnyLexicalExtension {
  const nodes = useSameList(passed ?? noNodes, isSameNode);
  // An inline array with the same blocks keeps the editor and its content.
  const list = blocks?.join(' ');
  const formatList = formats?.join(' ');
  return useMemo(() => {
    const isPlain =
      !own.named.length && !own.commands.length && !own.triggers.length;
    if (
      !nodes.length &&
      isPlain &&
      list === undefined &&
      formatList === undefined
    )
      return withBlockFailures(base);
    return defineExtension({
      name: '@heroui-editor/host',
      dependencies: [
        base,
        configExtension(blockLimitsExtension, { blocks: split<BlockId>(list) }),
        configExtension(formatLimitsExtension, {
          formats: split<FormatId>(formatList),
        }),
        definedExtension(own.blocks, builtInTypes, own.nodeBlocks),
        commandExtension(own),
        blockFailures,
      ],
      nodes: [...nodes],
    });
  }, [base, list, formatList, nodes, own]);
}
