import type { TextMatchTransformer } from '@lexical/markdown';
import type { TextNode } from 'lexical';
import type { CommandDefinition } from './define-command.ts';
import type { InlineDefinition } from './define-inline.ts';
import type { NodeBlockDefinition } from './define-node-block.ts';
import {
  $isInlineNode,
  type InlineKit,
  inlineClass,
  inlineHost,
} from './inline-node.tsx';
import { inlineFields, inlinePattern, writeInline } from './inline-text.ts';
import { insertInline } from './insert-inline.ts';

export type AttachInline = (kit: InlineKit) => AttachedInline;

export interface AttachedInline {
  block: NodeBlockDefinition;
  command: CommandDefinition;
}

const notLoaded = {
  en: 'This part did not load. Check the connection and try again.',
  'zh-CN': '这一部分没有加载出来，请检查网络后再试。',
};

type NodeClass = ReturnType<typeof inlineClass>;

function markdownRule(
  definition: InlineDefinition,
  klass: NodeClass
): TextMatchTransformer {
  const pattern = inlinePattern(definition.type);
  return {
    type: 'text-match',
    dependencies: [klass],
    importRegExp: pattern,
    regExp: new RegExp(`${pattern.source}$`),
    replace(node, [, words, fields]) {
      if (node.hasFormat('code')) return;
      node.replace(klass.create(inlineFields(definition, words, fields)));
    },
    export: (node) =>
      $isInlineNode(node) && node instanceof klass
        ? writeInline(definition, node.getLatest().__data)
        : null,
  };
}

/** Takes the place of what was typed after `@`. */
function $acceptInline(typed: TextNode, klass: NodeClass, data: object): void {
  typed.replace(klass.create(data)).selectNext(0, 0);
}

function attach(definition: InlineDefinition, kit: InlineKit): AttachedInline {
  const klass = inlineClass(definition, kit);
  const { type, label, icon, keywords, group, suggest } = definition;
  return {
    block: {
      kind: 'node-block',
      isInline: true,
      type,
      label,
      icon,
      isHidden: true,
      nodes: [klass],
      markdown: [markdownRule(definition, klass)],
      suggest:
        suggest &&
        ((query, lang) =>
          suggest(query, lang).map((item) => ({
            label: item.label,
            text: item.label,
            $insert: (node) =>
              $acceptInline(node, klass, { ...definition.data, ...item.data }),
          }))),
      register(editor) {
        let stop: (() => void) | undefined;
        const bind = () => {
          const state = inlineHost.read();
          if (!stop && 'module' in state)
            stop = state.module.registerInlineKeys(editor);
        };
        const stopListening = inlineHost.listen(bind);
        if (typeof document !== 'undefined') inlineHost.warm();
        bind();
        return () => {
          stopListening();
          stop?.();
        };
      },
    },
    command: {
      kind: 'command',
      isInline: true,
      id: type,
      label,
      icon,
      keywords,
      group,
      run: async ({ editor, notice }) => {
        try {
          await insertInline(editor, definition);
        } catch {
          notice(notLoaded, 'error');
        }
      },
    },
  };
}

const attached = new WeakMap<InlineDefinition, AttachedInline>();

/** One class per definition, so it can move between editors on a page. */
export function attachInline(
  definition: InlineDefinition,
  kit: InlineKit
): AttachedInline {
  const known = attached.get(definition) ?? attach(definition, kit);
  attached.set(definition, known);
  return known;
}
