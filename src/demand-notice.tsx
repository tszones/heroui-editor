import { Button } from '@heroui/react';
import { createPortal } from 'react-dom';
import type { DemandStatus } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';

/** Says why nothing opened yet, once the wait is noticeable. */
export function DemandNotice({
  status,
  onRetry,
  onClose,
}: {
  status: DemandStatus;
  onRetry: () => void;
  onClose?: () => void;
}) {
  const { commands } = useEditorMessages();
  if (status === 'loading') return null;
  const failed = status === 'failed';
  return createPortal(
    <div
      role={failed ? 'alert' : 'status'}
      data-editor-overlay=""
      className="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit max-w-[min(32rem,calc(100vw-2rem))] flex-wrap items-center gap-2 rounded-xl border border-separator bg-overlay px-3 py-2 text-sm text-overlay-foreground shadow-overlay"
    >
      {failed ? commands.partFailed : commands.partLoading}
      {failed ? (
        <Button size="sm" variant="secondary" onPress={onRetry}>
          {commands.retry}
        </Button>
      ) : null}
      {failed && onClose ? (
        <Button size="sm" variant="ghost" onPress={onClose}>
          {commands.dismiss}
        </Button>
      ) : null}
    </div>,
    document.body
  );
}
