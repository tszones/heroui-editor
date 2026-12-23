import { createPortal } from 'react-dom';
import { DemandFailure, noticeBox, type PartName } from './demand-failure.tsx';
import type { DemandStatus } from './demand-store.ts';
import { useEditorMessages } from './editor-messages.tsx';

/** Says why nothing opened yet, once the wait is noticeable. */
export function DemandNotice({
  status,
  ...failure
}: {
  status: DemandStatus;
  name?: PartName;
  onRetry: () => void;
  onClose?: () => void;
}) {
  const { commands } = useEditorMessages();
  if (status === 'loading') return null;
  if (status === 'failed') return <DemandFailure {...failure} />;
  return createPortal(
    <output data-editor-overlay="" className={noticeBox}>
      {commands.partLoading}
    </output>,
    document.body
  );
}
