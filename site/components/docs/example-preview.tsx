/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { type ReactNode, useId, useState } from 'react';
import { EditorLabelProvider } from '../../../src/editor-label.tsx';
import type { Messages } from '../../i18n/messages/index.ts';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { exampleLabel } from '../../lib/example-label.ts';
import type { PreviewOptions } from '../../lib/example-options.ts';
import { useExampleReset } from '../../lib/example-storage.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { DemoLanguage } from '../editor-language.tsx';
import { ExampleActions, ExampleControls } from './example-controls.tsx';
import { selectedSource, useExample } from './example-modules.ts';
import { SourceButton } from './example-source.tsx';

function scrollSourceIntoView(element: HTMLDivElement | null) {
  if (!element || typeof element.scrollIntoView !== 'function') return;
  requestAnimationFrame(() => element.scrollIntoView({ block: 'center' }));
}

function ExampleCardHeader({
  actions,
  title,
  description,
  label,
  example,
  headingLevel,
  source,
  open,
  onOpenChange,
}: {
  actions: ReactNode;
  title?: string;
  description?: string;
  label: string;
  example: string;
  headingLevel: 2 | 3;
  source: ExampleSource;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <>
      <div className="docs-example-card-header">
        {title ? <Heading>{title}</Heading> : null}
        {actions}
        <SourceButton
          example={example}
          label={label}
          source={source}
          open={open}
          onOpenChange={onOpenChange}
        />
      </div>
      {description ? (
        <p className="docs-example-card-description">{description}</p>
      ) : null}
    </>
  );
}

function exampleTitle(t: Messages, example: string) {
  return (
    t.exampleMeta[example as keyof typeof t.exampleMeta]?.title ??
    exampleLabel(example)
  );
}

export function ExamplePreview({
  example,
  title,
  description,
  controls = true,
  hidden = false,
  headingLevel = 3,
  sourceOpen,
  onSourceOpenChange,
}: {
  example: string;
  title?: string;
  description?: string;
  /** Property toggles stay on docs pages. The gallery hides them. */
  controls?: boolean;
  /** Hide a gallery card without discarding its editor state. */
  hidden?: boolean;
  headingLevel?: 2 | 3;
  sourceOpen?: boolean;
  onSourceOpenChange?: (open: boolean) => void;
}) {
  const { locale, t } = useI18n();
  const { Demo, source } = useExample(example);
  const [revision, reset] = useExampleReset(example);
  const [open, setOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [values, setValues] = useState<PreviewOptions>({ ...source.controls });
  const id = useId();
  const shown = selectedSource(source, values);
  const label = title ?? exampleTitle(t, example);

  return (
    <div
      ref={sourceOpen ? scrollSourceIntoView : undefined}
      className="not-prose docs-example-card my-6"
      data-example={example}
      data-locale={locale}
      hidden={hidden}
    >
      <ExampleCardHeader
        actions={
          <ExampleActions
            id={controls && source.controls ? id : undefined}
            label={label}
            open={open}
            ownLanguage={example === 'right-to-left'}
            onReset={reset}
            onToggle={() => setOpen((value) => !value)}
          />
        }
        title={title}
        description={description}
        label={label}
        example={example}
        headingLevel={headingLevel}
        source={shown}
        open={sourceOpen ?? codeOpen}
        onOpenChange={onSourceOpenChange ?? setCodeOpen}
      />
      <div className="docs-example">
        <ExampleStage
          controls={controls ? source.controls : undefined}
          controlsId={controls && source.controls ? id : undefined}
          open={open}
          values={values}
          onChange={setValues}
        >
          <EditorLabelProvider
            key={revision}
            label={formatMessage(t.examplesUi.editorLabel, { label })}
          >
            <DemoLanguage>
              <Demo {...values} />
            </DemoLanguage>
          </EditorLabelProvider>
        </ExampleStage>
      </div>
    </div>
  );
}

function ExampleStage({
  children,
  controls,
  controlsId,
  onChange,
  open,
  values,
}: {
  children: ReactNode;
  controls?: PreviewOptions;
  controlsId?: string;
  open: boolean;
  values: PreviewOptions;
  onChange: (values: PreviewOptions) => void;
}) {
  return (
    <div
      className="docs-example-stage"
      data-has-controls={Boolean(controls) || undefined}
    >
      <div className="docs-demo-layout" data-controls-open={open || undefined}>
        <div className="docs-example-demo">{children}</div>
        {controls && controlsId ? (
          <ExampleControls
            id={controlsId}
            open={open}
            defaults={controls}
            values={values}
            onChange={onChange}
          />
        ) : null}
      </div>
    </div>
  );
}
