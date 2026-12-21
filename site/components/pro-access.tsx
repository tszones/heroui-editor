import { useCallback, useSyncExternalStore } from 'react';
import { activeLicenseUntil } from '../lib/pro-tokens-api.ts';
import {
  getProTokensServerSnapshot,
  getProTokensSnapshot,
  revokeListedToken,
  setProTokenName,
  submitProToken,
  subscribeProTokens,
} from '../lib/pro-tokens-store.ts';
import {
  getPurchasesServerSnapshot,
  getPurchasesSnapshot,
  subscribePurchases,
} from '../lib/purchases-store.ts';
import { ProAccessPanel } from './pro-token-panel.tsx';

export function ProAccessSection({ userId }: { userId: string }) {
  const subscribeOrders = useCallback(
    (listener: () => void) => subscribePurchases(listener, userId),
    [userId]
  );
  const subscribeTokens = useCallback(
    (listener: () => void) => subscribeProTokens(listener, userId),
    [userId]
  );
  const purchases = useSyncExternalStore(
    subscribeOrders,
    getPurchasesSnapshot,
    getPurchasesServerSnapshot
  );
  const tokens = useSyncExternalStore(
    subscribeTokens,
    getProTokensSnapshot,
    getProTokensServerSnapshot
  );
  const ready = purchases.userId === userId && purchases.status === 'ready';
  const loading = tokens.status === 'idle' || tokens.status === 'loading';
  return (
    <ProAccessPanel
      licenseKnown={ready}
      licensedUntil={ready ? activeLicenseUntil(purchases.items) : null}
      tokens={loading ? null : tokens.tokens}
      tokenError={tokens.error}
      revealed={tokens.revealed}
      name={tokens.name}
      busy={tokens.busy}
      onName={setProTokenName}
      onCreate={() => void submitProToken(userId)}
      onRevoke={(id) => void revokeListedToken(userId, id)}
    />
  );
}
