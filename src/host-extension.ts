import {
  type AnyLexicalExtension,
  configExtension,
  defineExtension,
} from 'lexical';
import { useMemo } from 'react';
import type { EditorBlock } from './block-access.ts';
import { blockLimitsExtension } from './block-limits.ts';
import type { EditorProps } from './editor-config.ts';

/** Adds the host's nodes and block list to the editor's own extension. */
export function useHostExtension(
  base: AnyLexicalExtension,
  nodes: EditorProps['nodes'],
  blocks: EditorProps['blocks']
): AnyLexicalExtension {
  // An inline array with the same blocks keeps the editor and its content.
  const list = blocks?.join(' ');
  return useMemo(() => {
    if (!nodes?.length && list === undefined) return base;
    const allowed = list?.split(' ').filter(Boolean) as
      | EditorBlock[]
      | undefined;
    return defineExtension({
      name: '@heroui-editor/host',
      dependencies: [
        base,
        configExtension(blockLimitsExtension, { blocks: allowed }),
      ],
      nodes: [...(nodes ?? [])],
    });
  }, [base, list, nodes]);
}
