import { Switch } from '@heroui/react';
import { useSyncExternalStore } from 'react';
import { isCounted, setCounted, subscribeCounted } from '../lib/visits.ts';

/** Leaves this browser out of the statistics, or brings it back. */
export function VisitSwitch({ label }: { label: string }) {
  const counted = useSyncExternalStore(subscribeCounted, isCounted, () => true);
  return (
    <Switch isSelected={counted} onChange={setCounted}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {label}
      </Switch.Content>
    </Switch>
  );
}
