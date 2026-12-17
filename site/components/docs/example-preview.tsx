/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Modal } from '@heroui/react';
import { EditorLabelProvider, type EditorProps } from 'heroui-editor';
import { Code } from 'lucide-react';
import { type ComponentType, type ReactNode, useId, useState } from 'react';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import { exampleLabel } from '../../lib/example-label.ts';
import {
  exampleVariantKey,
  type PreviewOptions,
} from '../../lib/example-options.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { InlineText } from '../inline-text.tsx';
import { ExampleCode } from './example-code.tsx';
import { ExampleActions, ExampleControls } from './example-controls.tsx';

const examples = import.meta.glob<{ default: ComponentType<EditorProps> }>(
  '../../examples/*.tsx',
  { eager: true }
);
const sources = import.meta.glob<ExampleSource>('../../examples/*.tsx', {
  eager: true,
  query: '?example-source',
  import: 'default',
});

function getExample(example: string) {
  const path = `../../examples/${example}.tsx`;
  const Demo = examples[path]?.default;
  const source = sources[path];
  if (!Demo || !source) throw new Error(`Unknown editor example: ${example}`);
  return { Demo, source };
}

function selectedSource(source: ExampleSource, values: PreviewOptions) {
  const selected = source.controls
    ? source.variants?.[exampleVariantKey(source.controls, values)]
    : source;
  if (!selected)
    throw new Error('Missing source variant for the current controls');
  return selected;
}

function scrollSourceIntoView(element: HTMLDivElement | null) {
  if (!element || typeof element.scrollIntoView !== 'function') return;
  requestAnimationFrame(() => element.scrollIntoView({ block: 'center' }));
}

function SourceButton({
  example,
  label,
  source,
  open,
  onOpenChange,
}: {
  example: string;
  label: string;
  source: ExampleSource;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useI18n().t;
  const setCodeOpen = onOpenChange;
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="docs-example-view-code"
        aria-label={formatMessage(t.examplesUi.viewCodeLabel, { label })}
        onPress={() => setCodeOpen(true)}
      >
        <Code className="size-3.5" aria-hidden="true" />
        {t.examplesUi.viewCode}
      </Button>
      <Modal isOpen={open} onOpenChange={setCodeOpen}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog
              aria-label={formatMessage(t.examplesUi.sourceDialog, { label })}
              className="docs-code-dialog"
            >
              <Modal.Header>
                <Modal.Heading>{label}</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body>
                <p className="docs-code-note">
                  <InlineText text={t.examplesUi.sourceNote} />
                </p>
                <ExampleCode source={source} fileName={`${example}.tsx`} />
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}

function ExampleCardHeader({
  title,
  description,
  label,
  example,
  headingLevel,
  source,
  open,
  onOpenChange,
}: {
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
  const { Demo, source } = getExample(example);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const [internalCodeOpen, setInternalCodeOpen] = useState(false);
  const [values, setValues] = useState<PreviewOptions>(() => ({
    ...source.controls,
  }));
  const id = useId();
  const shown = selectedSource(source, values);
  const meta =
    t.exampleMeta[example as keyof typeof t.exampleMeta]?.title ??
    exampleLabel(example);
  const label = title ?? meta;
  const codeOpen = sourceOpen ?? internalCodeOpen;
  const setCodeOpen = onSourceOpenChange ?? setInternalCodeOpen;

  return (
    <div
      ref={sourceOpen ? scrollSourceIntoView : undefined}
      className="not-prose docs-example-card my-6"
      data-example={example}
      data-locale={locale}
      hidden={hidden}
    >
      <ExampleCardHeader
        title={title}
        description={description}
        label={label}
        example={example}
        headingLevel={headingLevel}
        source={shown}
        open={codeOpen}
        onOpenChange={setCodeOpen}
      />
      <div className="docs-example">
        <ExampleStage
          controls={controls ? source.controls : undefined}
          controlsId={controls && source.controls ? id : undefined}
          open={open}
          values={values}
          onChange={setValues}
          label={label}
          onReset={() => setRevision((value) => value + 1)}
          onToggle={() => setOpen((value) => !value)}
        >
          <EditorLabelProvider
            key={revision}
            label={formatMessage(t.examplesUi.editorLabel, { label })}
          >
            <Demo {...values} />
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
  onReset,
  onToggle,
  open,
  values,
  label,
}: {
  children: ReactNode;
  controls?: PreviewOptions;
  controlsId?: string;
  open: boolean;
  values: PreviewOptions;
  onChange: (values: PreviewOptions) => void;
  onReset: () => void;
  onToggle: () => void;
  label: string;
}) {
  return (
    <div
      className="docs-example-stage"
      data-has-controls={Boolean(controls) || undefined}
    >
      <ExampleActions
        id={controlsId}
        label={label}
        open={open}
        onReset={onReset}
        onToggle={onToggle}
      />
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
