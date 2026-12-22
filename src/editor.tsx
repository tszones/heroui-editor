import { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
import { useMemo, useState } from 'react';
import { BlockStylesContext, noStyles } from './block-style-context.tsx';
import type { EditorExtension } from './define-command.ts';
import { DefinedLabels } from './defined-labels.tsx';
import { currentProps } from './deprecated-props.ts';
import { type EditorProps, hostSuppliesNode } from './editor-config.ts';
import {
  baseEditorExtension,
  herouiEditorExtension,
} from './editor-extensions.ts';
import { EditorFrame } from './editor-frame.tsx';
import { useEditorLabelContext } from './editor-label.tsx';
import { EditorLanguageScope } from './editor-language-scope.tsx';
import { useEditorLifecycle } from './editor-lifecycle.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorPlaceholder } from './editor-placeholder.tsx';
import { sortExtensions } from './extension-list.ts';
import { FileUploadProvider } from './file-upload-provider.tsx';
import { useHostExtension } from './host-extension.ts';
import { ImageUploadContext } from './image-dialog.tsx';
import { BuiltInImageContext } from './image-insert.tsx';
import { ImageToolbarContext } from './image-options.ts';
import { InsertOptions } from './insert-options.ts';
import { checkProps } from './prop-check.ts';

export type { EditorProps } from './editor-config.ts';
export {
  baseEditorExtension,
  herouiEditorExtension,
} from './editor-extensions.ts';
export { markdownTransformers } from './markdown-transformers.ts';

const noExtensions: readonly EditorExtension[] = [];

export function Editor(allProps: EditorProps) {
  const {
    nodes,
    extensions = noExtensions,
    messages,
    uploadImage,
    uploadFile,
    extendedNodes = true,
    blocks,
    locale,
    dictation = false,
    embeds = false,
    emoji = true,
    equations = !hostSuppliesNode(nodes, 'formula'),
    ...props
  } = currentProps(allProps);
  checkProps(props);
  const insertOptions = useMemo(
    () => ({
      embeds: extendedNodes && embeds,
      emoji,
      dictation,
      equations: extendedNodes && equations,
    }),
    [extendedNodes, embeds, emoji, equations, dictation]
  );
  const own = useMemo(() => sortExtensions(extensions), [extensions]);
  const base = extendedNodes ? herouiEditorExtension : baseEditorExtension;
  const extension = useHostExtension(base, nodes, blocks, own);
  const builtInImage =
    !hostSuppliesNode(nodes, 'image') && (blocks?.includes('image') ?? true);

  const inner = (
    <DefinedLabels definitions={own.named}>
      <BlockStylesContext value={props.blockStyles ?? noStyles}>
        <BuiltInImageContext.Provider value={builtInImage}>
          <ImageUploadContext.Provider value={uploadImage}>
            <ImageToolbarContext.Provider value={props.imageToolbar !== false}>
              <InsertOptions.Provider value={insertOptions}>
                <LexicalExtensionComposer
                  extension={extension}
                  contentEditable={null}
                >
                  <FileUploadProvider
                    uploader={uploadFile}
                    images={!!uploadImage}
                  >
                    <EditorShell {...props} />
                  </FileUploadProvider>
                </LexicalExtensionComposer>
              </InsertOptions.Provider>
            </ImageToolbarContext.Provider>
          </ImageUploadContext.Provider>
        </BuiltInImageContext.Provider>
      </BlockStylesContext>
    </DefinedLabels>
  );
  return (
    <EditorLanguageScope locale={locale} messages={messages}>
      {inner}
    </EditorLanguageScope>
  );
}

function EditorShell({
  toolbar = true,
  slashMenu = true,
  selectionToolbar = true,
  statusBar = false,
  blockHandle = false,
  tableHoverActions = true,
  codeBlockWrap = true,
  readOnly = false,
  placeholder,
  'aria-label': ariaLabel,
  seed,
  defaultValue,
  onChange,
  onEditorReady,
  children,
  ...frame
}: EditorProps) {
  const messages = useEditorMessages();
  const [loadError, setLoadError] = useState(false);
  const contextLabel = useEditorLabelContext();
  useEditorLifecycle({
    defaultValue,
    loadError,
    onChange,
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
      selectionToolbar={selectionToolbar}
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
