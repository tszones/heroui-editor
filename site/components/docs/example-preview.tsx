/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Modal } from '@heroui/react';
import type { EditorProps } from 'heroui-editor';
import { Code } from 'lucide-react';
import { type ComponentType, type ReactNode, useId, useState } from 'react';
import {
  exampleVariantKey,
  type PreviewOptions,
} from '../../lib/example-options.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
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

function exampleLabel(example: string) {
  const text = example.replaceAll('-', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function SourceButton({
  example,
  label,
  source,
}: {
  example: string;
  label: string;
  source: ExampleSource;
}) {
  const [codeOpen, setCodeOpen] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="docs-example-view-code"
        onPress={() => setCodeOpen(true)}
      >
        <Code className="size-3.5" aria-hidden="true" />
        View code
      </Button>
      <Modal isOpen={codeOpen} onOpenChange={setCodeOpen}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog
              aria-label={`${label} source`}
              className="docs-code-dialog"
            >
              <Modal.Header>
                <Modal.Heading>{label}</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body>
                <p className="docs-code-note">
                  This file uses the published heroui-editor package.{' '}
                  <a href="/docs/installation">Read installation</a> before
                  adding it to your app.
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

export function ExamplePreview({
  example,
  title,
  description,
  controls = true,
  hidden = false,
}: {
  example: string;
  title?: string;
  description?: string;
  /** Property toggles stay on docs pages. The gallery hides them. */
  controls?: boolean;
  /** Hide a gallery card without discarding its editor state. */
  hidden?: boolean;
}) {
  const { Demo, source } = getExample(example);
  const [revision, setRevision] = useState(0);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<PreviewOptions>(() => ({
    ...source.controls,
  }));
  const id = useId();
  const shown = selectedSource(source, values);
  const label = title ?? exampleLabel(example);

  return (
    <div
      className="not-prose docs-example-card my-6"
      data-example={example}
      hidden={hidden}
    >
      <div className="docs-example-card-header">
        {title ? <h3>{title}</h3> : null}
        <SourceButton example={example} label={label} source={shown} />
      </div>
      {description ? (
        <p className="docs-example-card-description">{description}</p>
      ) : null}
      <div className="docs-example">
        <ExampleStage
          controls={controls ? source.controls : undefined}
          controlsId={controls && source.controls ? id : undefined}
          open={open}
          values={values}
          onChange={setValues}
          onReset={() => setRevision((value) => value + 1)}
          onToggle={() => setOpen((value) => !value)}
        >
          <Demo key={revision} {...values} />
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
}: {
  children: ReactNode;
  controls?: PreviewOptions;
  controlsId?: string;
  open: boolean;
  values: PreviewOptions;
  onChange: (values: PreviewOptions) => void;
  onReset: () => void;
  onToggle: () => void;
}) {
  return (
    <div
      className="docs-example-stage"
      data-has-controls={Boolean(controls) || undefined}
    >
      <ExampleActions
        id={controlsId}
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
