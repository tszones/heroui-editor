import { useLocale } from '@heroui/react';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { type ReactNode, type RefObject, useState } from 'react';
import { imageBleed } from './block-classes.ts';
import { createBlockExtension } from './block-editor-extension.ts';
import type { BlockKit } from './block-editor-parts.tsx';
import { BlockToolbar } from './block-editor-toolbar.tsx';
import { withBlockFailures } from './block-failure.tsx';
import { cn } from './cn.ts';
import { currentProps, type OldEditorProps } from './deprecated-props.ts';
import { useEditableAfterHydration } from './editable-after-hydration.ts';
import { EditorComposer } from './editor-composer.tsx';
import type { EditorProps } from './editor-config.ts';
import { useEditorLabelContext } from './editor-label.tsx';
import { EditorLanguageScope } from './editor-language-scope.tsx';
import { useEditorLifecycle } from './editor-lifecycle.ts';
import { useEditorMessages } from './editor-messages.tsx';
import { EditorPlaceholder } from './editor-placeholder.tsx';
import { watchEditorView } from './editor-view.ts';
import { nothingOpened, type OpenedEditor } from './rebuilt-check.ts';
import { TextDirection } from './text-direction-scope.tsx';

/** The names of 0.8 that this editor also had. */
type OldProps = Pick<
  OldEditorProps,
  'ariaLabel' | 'initialState' | 'onChangeDetails'
>;

export interface BlockEditorProps
  extends OldProps,
    Pick<
      EditorProps,
      | 'aria-label'
      | 'children'
      | 'className'
      | 'contentClassName'
      | 'defaultValue'
      | 'locale'
      | 'messages'
      | 'onChange'
      | 'onEditorReady'
      | 'placeholder'
      | 'readOnly'
      | 'seed'
    > {
  /** What a document can contain besides text. Read once, when it mounts. */
  blocks: readonly BlockKit[];
  /**
   * `false` hides the toolbar; an element takes its place. It stays on the
   * screen while the page scrolls a long text. @default true
   */
  toolbar?: boolean | ReactNode;
}

/**
 * An editor made of the blocks you import. It saves the same JSON as `Editor`,
 * looks the same, and leaves the other blocks out of your app.
 */
export function BlockEditor({ blocks, toolbar, ...rest }: BlockEditorProps) {
  const { locale, messages, ...props } = currentProps(rest);
  // A new editor would drop the text, so an inline array must not count as one.
  const [setup] = useState(() => ({
    blocks,
    extension: withBlockFailures(createBlockExtension(blocks)),
  }));
  const [opened] = useState(() => ({ current: nothingOpened() }));
  const inner = (
    <EditorComposer extension={setup.extension} opened={opened}>
      <BlockEditorFrame
        {...props}
        opened={opened}
        blocks={setup.blocks}
        toolbar={toolbar}
      />
    </EditorComposer>
  );
  const provided = setup.blocks.reduceRight<ReactNode>(
    (child, { name, Provider }) =>
      Provider ? <Provider key={name}>{child}</Provider> : child,
    inner
  );
  return (
    <EditorLanguageScope locale={locale} messages={messages}>
      {provided}
    </EditorLanguageScope>
  );
}

function BlockContent({
  blocks,
  className,
  label,
  placeholder,
  readOnly,
}: {
  blocks: readonly BlockKit[];
  className?: string;
  label: string;
  placeholder: string | null;
  readOnly: boolean;
}) {
  const { table } = useEditorMessages();
  const editable = useEditableAfterHydration();
  return (
    <div
      ref={watchEditorView}
      data-editor-scroll
      // Text that cannot be edited takes no focus, so its scroll area does.
      tabIndex={readOnly ? 0 : -1}
      className="relative min-h-0 flex-1 overflow-y-auto outline-none [scrollbar-width:thin]"
    >
      <div className="relative mx-auto grid min-h-full w-full max-w-[var(--editor-column,100%)] grid-cols-[minmax(0,1fr)] grid-rows-[1fr]">
        <TextDirection />
        <ContentEditable
          {...editable}
          aria-label={label}
          data-table-label={table.label}
          className={cn(
            'outline-none [:where(&)]:py-4 [:where(&)]:ps-8 [:where(&)]:pe-4 [:where(&)]:text-base [:where(&)]:leading-7 sm:[:where(&)]:pe-5',
            imageBleed,
            className
          )}
        />
        {placeholder === null ? null : (
          <EditorPlaceholder text={placeholder} className={className} />
        )}
        {blocks.map(({ name, Layer }) => (Layer ? <Layer key={name} /> : null))}
      </div>
    </div>
  );
}

function BlockEditorFrame({
  'aria-label': ariaLabel,
  blocks,
  children,
  className,
  contentClassName,
  defaultValue,
  onChange,
  onEditorReady,
  opened,
  placeholder = 'Write something.',
  readOnly = false,
  seed,
  toolbar = true,
}: Omit<BlockEditorProps, 'locale' | 'messages' | keyof OldProps> & {
  opened: RefObject<OpenedEditor>;
}) {
  const { commands } = useEditorMessages();
  const label = useEditorLabelContext();
  const { locale, direction } = useLocale();
  const [loadError, setLoadError] = useState(false);
  // The prompt would show through a document that loads after the first paint.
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
  const tools = toolbar === true ? <BlockToolbar blocks={blocks} /> : toolbar;
  return (
    <div
      lang={locale}
      dir={direction}
      data-editor-frame=""
      data-readonly={readOnly || loadError ? 'true' : undefined}
      className={cn(
        // `clip` lets the toolbar stick to the page.
        'flex min-h-0 min-w-0 flex-col overflow-clip',
        // `:where` so that any class of yours wins over the look below.
        '[:where(&)]:rounded-xl [:where(&)]:border [:where(&)]:border-separator [:where(&)]:bg-background [:where(&)]:text-foreground [:where(&)]:shadow-surface',
        className
      )}
    >
      <div data-editor-head="" className="bg-inherit">
        {readOnly || loadError ? null : tools}
      </div>
      {loadError ? (
        <p
          className="px-5 py-6 text-sm text-danger-soft-foreground"
          role="alert"
        >
          {commands.loadError}
        </p>
      ) : (
        <BlockContent
          blocks={blocks}
          className={contentClassName}
          label={ariaLabel ?? label ?? 'Document'}
          placeholder={isLoaded ? placeholder : null}
          readOnly={readOnly}
        />
      )}
      {children}
    </div>
  );
}
