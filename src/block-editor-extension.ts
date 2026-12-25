import { HistoryExtension } from '@lexical/history';
import { HeadingAnnounceExtension } from '@lexical/rich-text';
import { mergeRegister } from '@lexical/utils';
import { defineExtension, type LexicalEditor } from 'lexical';
import type { BlockKit } from './block-editor-parts.tsx';
import { lineRulesOf } from './block-line-rules.ts';
import { watchEarlyTyping } from './early-typing.ts';
import { holdPaste } from './held-paste.ts';
import { setMarkdownAccess } from './markdown-registry.ts';
import { plainRichTextExtension } from './plain-rich-text.ts';
import { safeRenderingExtension } from './safe-rendering.ts';
import { registerTextShortcuts } from './text-shortcuts.ts';
import { registerUndoState } from './undo-state.ts';
import { whenIdle } from './when-idle.ts';
import { editorTheme } from './writer-theme.ts';

/**
 * Markdown arrives after the first paint. What was typed before it takes effect
 * then, and a paste waits for it.
 */
function registerMarkdownLater(
  editor: LexicalEditor,
  blocks: readonly BlockKit[]
): () => void {
  let stopped = false;
  let stop: (() => void) | undefined;
  let loading: Promise<void> | undefined;
  const early = watchEarlyTyping(editor, lineRulesOf(blocks));
  const loadRules = async () => {
    const [markdown, ...rules] = await Promise.all([
      import('./block-markdown.ts'),
      ...blocks.map((block) => block.markdown?.() ?? []),
    ]);
    return { ...markdown, rules: rules.flat() };
  };
  const start = async () => {
    const { registerMarkdown, rules } = await loadRules();
    if (stopped) return;
    stop = registerMarkdown(editor, rules, early.finish());
  };
  // A failed download leaves plain typing; the next mount asks again.
  const load = () => {
    loading ??= start().catch(() => {
      loading = undefined;
    });
    return loading;
  };
  setMarkdownAccess(editor, async () => {
    const { markdownOf, $readMarkdown, rules } = await loadRules();
    return {
      write: (state) => markdownOf(state, rules, editor),
      $read: (text) => $readMarkdown(text, rules),
    };
  });
  const cancel = mergeRegister(
    holdPaste(editor, () => (stop ? null : load())),
    editor.registerRootListener((root) => {
      if (root && !stop) return whenIdle(() => void load());
    })
  );
  return () => {
    stopped = true;
    early.stop();
    cancel();
    stop?.();
  };
}

// The text area sets its own height, so that yours can take its place.
const theme = {
  ...editorTheme,
  root: editorTheme.root?.replace('min-h-full ', ''),
};

/** Text, undo, and what the blocks bring along. */
export function createBlockExtension(blocks: readonly BlockKit[]) {
  return defineExtension({
    name: '@heroui-editor/blocks',
    namespace: 'heroui-editor',
    theme,
    dependencies: [
      plainRichTextExtension,
      HeadingAnnounceExtension,
      HistoryExtension,
      safeRenderingExtension,
      ...blocks.flatMap((block) => block.extensions ?? []),
    ],
    nodes: blocks.flatMap((block) => block.nodes ?? []),
    register: (editor, _, state) =>
      mergeRegister(
        registerUndoState(editor, state.getDependency(HistoryExtension).output),
        registerTextShortcuts(editor),
        registerMarkdownLater(editor, blocks),
        ...blocks.map((block) => block.register?.(editor) ?? (() => {}))
      ),
  });
}
