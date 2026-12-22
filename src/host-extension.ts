import {
  type AnyLexicalExtension,
  configExtension,
  defineExtension,
} from 'lexical';
import { useMemo } from 'react';
import type { EditorBlock } from './block-access.ts';
import { blockLimitsExtension } from './block-limits.ts';
import { builtInTypes } from './built-in-types.ts';
import { commandExtension } from './defined-commands.tsx';
import { definedExtension } from './defined-extension.ts';
import type { EditorProps } from './editor-config.ts';
import type { sortExtensions } from './extension-list.ts';

/** Adds what the host passes to the editor's own extension. */
export function useHostExtension(
  base: AnyLexicalExtension,
  nodes: EditorProps['nodes'],
  blocks: EditorProps['blocks'],
  own: ReturnType<typeof sortExtensions>
): AnyLexicalExtension {
  // An inline array with the same blocks keeps the editor and its content.
  const list = blocks?.join(' ');
  return useMemo(() => {
    const isPlain =
      !own.named.length && !own.commands.length && !own.triggers.length;
    if (!nodes?.length && list === undefined && isPlain) return base;
    const allowed = list?.split(' ').filter(Boolean) as
      | EditorBlock[]
      | undefined;
    return defineExtension({
      name: '@heroui-editor/host',
      dependencies: [
        base,
        configExtension(blockLimitsExtension, { blocks: allowed }),
        definedExtension(own.blocks, builtInTypes, own.nodeBlocks),
        commandExtension(own),
      ],
      nodes: [...(nodes ?? [])],
    });
  }, [base, list, nodes, own]);
}
