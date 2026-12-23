import { DemandFailure, type PartName } from './demand-failure.tsx';
import type { DemandStatus } from './demand-store.ts';
import { useFirstMessages } from './first-messages.tsx';
import { NoticeBar } from './notice-bar.tsx';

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
  const { commands } = useFirstMessages();
  if (status === 'loading') return null;
  if (status === 'failed') return <DemandFailure {...failure} />;
  return <NoticeBar>{commands.partLoading}</NoticeBar>;
}
