import { Button, Modal } from '@heroui/react';
import { Code } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useMessages } from '../../i18n/provider.tsx';
import type { StyleId } from '../../lib/component-styles.ts';
import type { ExampleSource } from '../../lib/example-types.ts';
import { installCommand } from '../../lib/registry-catalog.ts';
import { styleUsage } from '../../lib/style-usage.ts';
import { CodeBlock } from '../code-block.tsx';
import { CommandLine } from '../command-line.tsx';
import { ExampleCode } from '../docs/example-code.tsx';
import { InlineText } from '../inline-text.tsx';

const sources = import.meta.glob<ExampleSource>('../../registry/*.tsx', {
  query: '?registry-source',
  import: 'default',
});

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="style-code-step">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function StyleSource({ id, source }: { id: StyleId; source: ExampleSource }) {
  const { componentStyles: t } = useMessages();
  const usage = styleUsage(id, source.code);
  return (
    <>
      <Step title={t.install}>
        <CommandLine command={installCommand(id, window.location.origin)} />
        <p className="docs-code-note">
          <InlineText text={t.setup} />
        </p>
      </Step>
      {usage ? (
        <Step title={t.usage}>
          <CodeBlock>{usage}</CodeBlock>
        </Step>
      ) : null}
      <Step title={t.source}>
        <ExampleCode source={source} fileName={`${id}.tsx`} />
      </Step>
    </>
  );
}

/** Shows what a style consists of before anything is copied. */
export function StyleCodeButton({ id }: { id: StyleId }) {
  const { componentStyles: t } = useMessages();
  const [isOpen, setOpen] = useState(false);
  const [source, setSource] = useState<ExampleSource>();
  const name = t.names[id];
  const open = async () => {
    setSource(await sources[`../../registry/${id}.tsx`]());
    setOpen(true);
  };
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="shrink-0 text-muted"
        aria-label={`${t.viewCode}: ${name}`}
        onPress={open}
      >
        <Code aria-hidden="true" className="size-3.5" />
        {t.code}
      </Button>
      <Modal isOpen={isOpen} onOpenChange={setOpen}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog
              aria-label={`${t.viewCode}: ${name}`}
              className="docs-code-dialog"
            >
              <Modal.Header>
                <Modal.Heading>{name}</Modal.Heading>
                <Modal.CloseTrigger />
              </Modal.Header>
              <Modal.Body>
                {source ? <StyleSource id={id} source={source} /> : null}
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
