import { I18nProvider, useLocale } from '@heroui/react';
import { HistoryExtension } from '@lexical/history';
import { CheckListExtension, ListExtension } from '@lexical/list';
import { registerMarkdownShortcuts } from '@lexical/markdown';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import { HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { RichTextExtension } from '@lexical/rich-text';
import { TableExtension } from '@lexical/table';
import { mergeRegister } from '@lexical/utils';
import { defineExtension } from 'lexical';
import { useEffect, useMemo, useState } from 'react';
import { registerAccessibleLists } from './accessible-lists.ts';
import { FeedbackNode, RubyNode } from './annotation-nodes.tsx';
import { registerAutoLink } from './auto-link.ts';
import { blockLimitsExtension } from './block-limits.ts';
import { BlockStylesContext, noStyles } from './block-style-context.tsx';
import { blockStyleExtension } from './block-style-extension.ts';
import { calloutExtension } from './callout-keys.ts';
import { registerCheckListShortcut } from './check-list-shortcut.ts';
import { clipboardExtension } from './clipboard.ts';
import { codeGroupExtension } from './code-group-node.ts';
import { CommentMarkNode } from './comment-node.tsx';
import { type EditorProps, hostSuppliesNode } from './editor-config.ts';
import { EditorFrame } from './editor-frame.tsx';
import { useEditorLabelContext } from './editor-label.tsx';
import { useEditorLifecycle } from './editor-lifecycle.ts';
import {
  EditorMessagesProvider,
  useEditorMessages,
} from './editor-messages.tsx';
import { EditorPlaceholder } from './editor-placeholder.tsx';
import { EmbedNode } from './embed-node.tsx';
import { EquationNode } from './equation-node.tsx';
import { registerFindShortcut } from './find-command.ts';
import { registerFormatShortcuts } from './format-shortcuts.ts';
import { registerHorizontalRule } from './horizontal-rule.ts';
import { useHostExtension } from './host-extension.ts';
import { ImageUploadContext } from './image-dialog.tsx';
import {
  BuiltInImageContext,
  registerImageFiles,
  useImageInsertion,
} from './image-insert.tsx';
import { ImageNode, registerImageSelection } from './image-node.tsx';
import { InsertOptions } from './insert-options.ts';
import { typingRules } from './markdown-limits.ts';
import { registerMarkdownPaste } from './markdown-paste.ts';
import { markdownTransformers } from './markdown-transformers.ts';
import { PullQuoteNode } from './pull-quote-node.ts';
import { safeRenderingExtension } from './safe-rendering.ts';
import { SplitBlockNode, SplitLaneNode } from './split-block.ts';
import { registerSplitBlock } from './split-block-keys.ts';
import {
  SuggestionBlockNode,
  SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { registerTabIndentation } from './tab-indentation.ts';
import { editorTheme } from './theme.ts';

export type { EditorProps } from './editor-config.ts';
export { markdownTransformers } from './markdown-transformers.ts';

/**
 * The editor's root extension. Markdown input rules live here so every consumer
 * gets `# `, `- `, `> `, and `` ` `` shortcuts without wiring them again.
 */
export const baseEditorExtension = defineExtension({
  name: '@heroui-editor/base',
  namespace: 'heroui-editor/base',
  dependencies: [
    blockLimitsExtension,
    RichTextExtension,
    HistoryExtension,
    ListExtension,
    CheckListExtension,
    blockStyleExtension,
    safeRenderingExtension,
    TableExtension,
    clipboardExtension,
  ],
  nodes: [HorizontalRuleNode, ImageNode],
  theme: editorTheme,
  register: (editor) => {
    const rules = markdownTransformers.filter(
      (rule) => !('dependencies' in rule) || editor.hasNodes(rule.dependencies)
    );
    return mergeRegister(
      registerMarkdownShortcuts(editor, typingRules(editor, rules)),
      registerAutoLink(editor),
      registerFormatShortcuts(editor),
      registerFindShortcut(editor),
      registerCheckListShortcut(editor),
      registerTabIndentation(editor),
      registerHorizontalRule(editor),
      registerImageSelection(editor),
      registerMarkdownPaste(editor, rules),
      registerAccessibleLists(editor)
    );
  },
});

export const herouiEditorExtension = defineExtension({
  name: '@heroui-editor/core',
  namespace: 'heroui-editor',
  dependencies: [baseEditorExtension, codeGroupExtension, calloutExtension],
  nodes: [
    EmbedNode,
    EquationNode,
    PullQuoteNode,
    SplitBlockNode,
    SplitLaneNode,
    RubyNode,
    FeedbackNode,
    CommentMarkNode,
    SuggestionMarkNode,
    SuggestionBlockNode,
  ],
  register: registerSplitBlock,
});

export function Editor({
  nodes,
  messages,
  uploadImage,
  extendedNodes = true,
  blocks,
  locale,
  dictation = false,
  embeds = false,
  emoji = true,
  equations = !hostSuppliesNode(nodes, 'formula'),
  ...props
}: EditorProps) {
  const app = { ...useLocale(), messages: useEditorMessages() };
  const insertOptions = useMemo(
    () => ({
      embeds: extendedNodes && embeds,
      emoji,
      dictation,
      equations: extendedNodes && equations,
    }),
    [extendedNodes, embeds, emoji, equations, dictation]
  );
  const base = extendedNodes ? herouiEditorExtension : baseEditorExtension;
  const extension = useHostExtension(base, nodes, blocks);

  const builtInImage =
    !hostSuppliesNode(nodes, 'image') && (blocks?.includes('image') ?? true);

  const inner = (
    <BlockStylesContext value={props.blockStyles ?? noStyles}>
      <BuiltInImageContext.Provider value={builtInImage}>
        <ImageUploadContext.Provider value={uploadImage}>
          <InsertOptions.Provider value={insertOptions}>
            <LexicalExtensionComposer
              extension={extension}
              contentEditable={null}
            >
              {uploadImage && !props.readOnly ? <ImageFiles /> : null}
              <EditorShell {...props} />
            </LexicalExtensionComposer>
          </InsertOptions.Provider>
        </ImageUploadContext.Provider>
      </BuiltInImageContext.Provider>
    </BlockStylesContext>
  );
  // Always in place: a wrapper that comes and goes would create the editor
  // again, and what was written would be gone.
  return (
    <I18nProvider locale={locale ?? app.locale}>
      <EditorMessagesProvider messages={messages ?? app.messages}>
        {inner}
      </EditorMessagesProvider>
    </I18nProvider>
  );
}

/** Pasted and dropped image files, with the dialog that describes them. */
function ImageFiles() {
  const [editor] = useLexicalComposerContext();
  const { openImage, imageDialog } = useImageInsertion(editor);

  useEffect(() => registerImageFiles(editor, openImage), [editor, openImage]);
  return imageDialog;
}

function EditorShell({
  toolbar = true,
  slashMenu = true,
  floatingToolbar = true,
  statusBar = false,
  blockHandle = false,
  tableHoverActions = true,
  codeBlockWrap = true,
  readOnly = false,
  placeholder,
  ariaLabel,
  seed,
  initialState,
  onChange,
  onChangeDetails,
  onEditorReady,
  children,
  ...frame
}: EditorProps) {
  const messages = useEditorMessages();
  const [loadError, setLoadError] = useState<string | null>(null);
  const contextLabel = useEditorLabelContext();
  useEditorLifecycle({
    hasInitialState: initialState != null && initialState !== '',
    initialState,
    loadError,
    loadErrorMessage: messages.commands.loadError,
    onChange,
    onChangeDetails,
    onEditorReady,
    readOnly,
    seed,
    setLoadError,
  });

  return (
    <EditorFrame
      {...frame}
      ariaLabel={ariaLabel ?? contextLabel ?? messages.writing.document}
      blockHandle={blockHandle}
      tableHoverActions={tableHoverActions}
      codeBlockWrap={codeBlockWrap}
      floatingToolbar={floatingToolbar}
      loadError={loadError ? messages.commands.loadError : null}
      placeholder={<EditorPlaceholder text={placeholder} />}
      readOnly={readOnly}
      slashMenu={slashMenu}
      statusBar={statusBar}
      toolbar={toolbar}
    >
      {children}
    </EditorFrame>
  );
}
