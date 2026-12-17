import { AlertDialog, Button } from '@heroui/react';

import { useEditorMessages } from './editor-messages.tsx';

/** Confirmation shown before a hovered table column is deleted. */
export function TableDeleteColumnDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const { table } = useEditorMessages();
  return (
    <AlertDialog isOpen={open} onOpenChange={onOpenChange}>
      <AlertDialog.Backdrop
        isDismissable
        isKeyboardDismissDisabled={false}
        isOpen={open}
        onOpenChange={onOpenChange}
      >
        <AlertDialog.Container>
          <AlertDialog.Dialog>
            <AlertDialog.CloseTrigger aria-label={table.closeDialog} />
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger" />
              <AlertDialog.Heading>
                {table.deleteColumnTitle}
              </AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>{table.deleteColumnDescription}</AlertDialog.Body>
            <AlertDialog.Footer>
              <Button variant="tertiary" onPress={() => onOpenChange(false)}>
                {table.cancel}
              </Button>
              <Button variant="danger" onPress={onConfirm}>
                {table.deleteColumnConfirm}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
