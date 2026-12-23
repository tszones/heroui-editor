import type { MultilineElementTransformer } from '@lexical/markdown';
import type { ElementNode, Klass, LexicalNode } from 'lexical';
import { parseBlockData, safely } from './block-data.ts';
import { contentsEntries } from './contents-entries.ts';
import type { ContentsDefinition } from './define-contents.ts';
import { $sectionsOf } from './section-list.ts';

const end = '<!-- /toc -->';

const rootOf = (node: LexicalNode): ElementNode | null =>
  node.getParents().at(-1) ?? null;

const wordsOf = (text: string) => text.replace(/[\\[\]*_`~]/g, '\\$&');

export type ContentsClass = Klass<LexicalNode> & {
  create(saved: object): LexicalNode;
};

/**
 * Links in a list, which every other program shows. The comments around it say
 * that it writes itself: they are how other tools mark one, and no page shows
 * them.
 */
export function contentsRule(
  definition: ContentsDefinition,
  klass: ContentsClass
): MultilineElementTransformer {
  return {
    type: 'multiline-element',
    dependencies: [klass],
    regExpStart: /^<!-- toc(?: (\{.*\}))? -->\s*$/,
    replace: () => false,
    handleImportAfterStartMatch({
      lines,
      rootNode,
      startMatch,
      startLineIndex,
    }) {
      const last = lines.findIndex(
        (line, index) => index > startLineIndex && line.trim() === end
      );
      if (last < 0) return null;
      const saved = { ...definition.data, ...parseBlockData(startMatch[1]) };
      rootNode.append(klass.create(saved));
      return [true, last];
    },
    export(node) {
      if (!(node instanceof klass) || !('__data' in node)) return null;
      const data = node.__data as object;
      const root = rootOf(node);
      const sections = root
        ? $sectionsOf(root).filter(({ isNested }) => !isNested)
        : [];
      const { isNumbered } = definition.contents;
      const isOrdered = safely(
        definition,
        () => isNumbered?.(data) ?? false,
        false
      );
      const lines = contentsEntries(sections).map(({ depth, id, text }) => {
        const mark = isOrdered ? '1.' : '-';
        const indent = ' '.repeat(depth * (mark.length + 1));
        return `${indent}${mark} [${wordsOf(text)}](#${id})`;
      });
      const isPlain = JSON.stringify(data) === JSON.stringify(definition.data);
      const fields = isPlain ? '' : ` ${JSON.stringify(data)}`;
      return [`<!-- toc${fields} -->`, ...lines, end].join('\n');
    },
  };
}
