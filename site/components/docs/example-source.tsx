/*! @license HeroUI documentation portions: Copyright 2025 NextUI Inc.
 * Apache-2.0; modified for HeroUI Editor. See ../../../THIRD_PARTY_NOTICES.md.
 */
import { Button, Modal } from '@heroui/react';
import { Code } from 'lucide-react';
import { formatMessage, useI18n } from '../../i18n/provider.tsx';
import type { ExampleSource } from '../../lib/example-types.ts';
import { InlineText } from '../inline-text.tsx';
import { LibrarySource } from '../library-guide.tsx';
import { ExampleCode } from './example-code.tsx';

/** Opens the code of the demo as it is set right now. */
export function SourceButton({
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
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="docs-example-view-code"
        aria-label={formatMessage(t.examplesUi.viewCodeLabel, { label })}
        onPress={() => onOpenChange(true)}
      >
        <Code className="size-3.5" aria-hidden="true" />
        {t.examplesUi.viewCode}
      </Button>
      <Modal isOpen={open} onOpenChange={onOpenChange}>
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
                <LibrarySource />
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
