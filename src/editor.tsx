import { DecoratorNode, type LexicalEditor } from 'lexical';
import { type RefObject, useMemo, useState } from 'react';
import { BlockStylesContext, noStyles } from './block-style-context.tsx';
import type { EditorExtension } from './define-command.ts';
import { DefinedLabels } from './defined-labels.tsx';
import { DemandNotice } from './demand-notice.tsx';
import { currentProps } from './deprecated-props.ts';
import { EditorComposer } from './editor-composer.tsx';
import { type EditorProps, hostSuppliesNode } from './editor-config.ts';
import {
  baseEditorExtension,
  herouiEditorExtension,
} from './editor-extensions.ts';
import { EditorFrame } from './editor-frame.tsx';
import { useEditorLabelContext } from './editor-label.tsx';
import { EditorLanguageScope } from './editor-language-scope.tsx';
import { useEditorLifecycle } from './editor-lifecycle.ts';
import { EditorPlaceholder } from './editor-placeholder.tsx';
import { sortExtensions } from './extension-list.ts';
import { FileUploadProvider } from './file-upload-provider.tsx';
import { useFirstMessages } from './first-messages.tsx';
import { useHostExtension } from './host-extension.ts';
import { BuiltInImageContext } from './image-insert.tsx';
import { ImageToolbarContext } from './image-options.ts';
import {
  FileUploadContext,
  ImageUploadContext,
} from './image-upload-context.ts';
import { InsertOptions } from './insert-options.ts';
import { assertOneLexical } from './one-lexical.ts';
import { checkProps } from './prop-check.ts';
import { nothingOpened, type OpenedEditor } from './rebuilt-check.ts';
import { useSameList } from './same-list.ts';
import { withWriting } from './writing-on-demand.tsx';

export type { EditorProps } from './editor-config.ts';
export {
  baseEditorExtension,
  herouiEditorExtension,
} from './editor-extensions.ts';

/** Turns pasted links into embeds, once pasting is there. */
const registerEmbeds = (editor: LexicalEditor) =>
  withWriting((part) => part.registerEmbedPaste(editor));

const noExtensions: readonly EditorExtension[] = [];
const inlineKit = { Base: DecoratorNode, Notice: DemandNotice };

export function Editor(allProps: EditorProps) {
  const {
    nodes,
    extensions = noExtensions,
    messages,
    uploadImage,
    uploadFile,
    extendedNodes = true,
    blocks,
    formats,
    locale,
    dictation = false,
    embeds = false,
    emoji = true,
    equations = !hostSuppliesNode(nodes, 'formula'),
    ...props
  } = currentProps(allProps);
  checkProps(props);
  assertOneLexical();
  const insertOptions = useMemo(
    () => ({
      embeds: extendedNodes && embeds,
      registerEmbeds: extendedNodes && embeds ? registerEmbeds : undefined,
      emoji,
      dictation,
      equations: extendedNodes && equations,
    }),
    [extendedNodes, embeds, emoji, equations, dictation]
  );
  const entries = useSameList(extensions);
  const own = useMemo(() => sortExtensions(entries, inlineKit), [entries]);
  const base = extendedNodes ? herouiEditorExtension : baseEditorExtension;
  const [opened] = useState(() => ({ current: nothingOpened() }));
  const extension = useHostExtension(base, nodes, { blocks, formats }, own);
  const builtInImage =
    !hostSuppliesNode(nodes, 'image') && (blocks?.includes('image') ?? true);

  const inner = (
    <DefinedLabels definitions={own.named}>
      <BlockStylesContext value={props.blockStyles ?? noStyles}>
        <BuiltInImageContext.Provider value={builtInImage}>
          <ImageUploadContext.Provider value={uploadImage}>
            <FileUploadContext value={uploadFile}>
              <ImageToolbarContext.Provider
                value={props.imageToolbar !== false}
              >
                <InsertOptions.Provider value={insertOptions}>
                  <EditorComposer extension={extension} opened={opened}>
                    <FileUploadProvider
                      uploader={uploadFile}
                      images={!!uploadImage}
                    >
                      <EditorShell {...props} opened={opened} />
                    </FileUploadProvider>
                  </EditorComposer>
                </InsertOptions.Provider>
              </ImageToolbarContext.Provider>
            </FileUploadContext>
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
  opened,
  children,
  ...frame
}: EditorProps & { opened: RefObject<OpenedEditor> }) {
  const messages = useFirstMessages();
  const [loadError, setLoadError] = useState(false);
  const contextLabel = useEditorLabelContext();
  // The document given loads after the first paint. The editor is empty until
  // then, and its prompt would show through the text.
  const [isLoaded, setLoaded] = useState(!defaultValue && !seed);
  useEditorLifecycle({
    defaultValue,
    isLoaded,
    loadError,
    onChange,
    onEditorReady,
    opened,
    readOnly,
    seed,
    setLoaded,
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
      placeholder={isLoaded && <EditorPlaceholder text={placeholder} />}
      readOnly={readOnly}
      slashMenu={slashMenu}
      statusBar={statusBar}
      toolbar={toolbar}
    >
      {children}
    </EditorFrame>
  );
}
