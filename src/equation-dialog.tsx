import { Modal, useLocale } from '@heroui/react';
import { useEditorMessages } from './editor-messages.tsx';
import { EquationFields } from './equation-editor.tsx';
import type { Equation } from './equation-preview.tsx';

/** Changes or removes an equation that is already in the document. */
export function EquationDialog({
  initial,
  insert,
  remove,
  close,
}: {
  initial: Equation;
  insert: (latex: string) => void;
  remove: () => void;
  close: () => void;
}) {
  const { direction } = useLocale();
  const { writing, table } = useEditorMessages();
  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Modal.Container>
        <Modal.Dialog
          dir={direction}
          aria-label={writing.equation}
          className="gap-4"
        >
          <Modal.CloseTrigger aria-label={table.closeDialog} />
          <Modal.Header>
            <Modal.Heading>{writing.equation}</Modal.Heading>
          </Modal.Header>
          <EquationFields initial={initial} insert={insert} remove={remove} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
