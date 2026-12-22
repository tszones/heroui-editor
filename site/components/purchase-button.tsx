import { toast } from '@heroui/react';
import { useState, useSyncExternalStore } from 'react';
import { localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { startCheckout } from '../lib/checkout-api.ts';
import {
  getCheckoutServerStatus,
  getCheckoutStatus,
  refreshCheckoutStatus,
  subscribeCheckoutStatus,
} from '../lib/checkout-status.ts';
import { LoadingButton } from './loading-button.tsx';

export function PurchaseButton({
  label,
  size,
  fullWidth,
  className,
}: {
  label: string;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}) {
  const { locale, t } = useI18n();
  const [pending, setPending] = useState(false);
  const status = useSyncExternalStore(
    subscribeCheckoutStatus,
    getCheckoutStatus,
    getCheckoutServerStatus
  );
  const enabled = status === 'test' || status === 'live';
  const notice = status === 'live' ? null : t.checkout[status];
  async function buy() {
    if (pending || !enabled) return;
    setPending(true);
    // A changed mode must be shown before another purchase attempt.
    if ((await refreshCheckoutStatus()) !== status) {
      setPending(false);
      return;
    }
    const returnPath =
      typeof window === 'undefined'
        ? localizePath(locale, '/pricing')
        : window.location.pathname +
          window.location.search +
          window.location.hash;
    const outcome = await startCheckout({ locale, returnPath });
    if (outcome.kind === 'disabled') {
      setPending(false);
      toast.warning(t.checkout.notReady);
      return;
    }
    if (outcome.kind === 'error') {
      setPending(false);
      toast.danger(t.checkout.failed);
      return;
    }
    window.location.assign(outcome.url);
  }
  return (
    <div className={fullWidth ? 'w-full space-y-2' : 'space-y-2'}>
      <LoadingButton
        busy={pending}
        disabled={pending || !enabled}
        label={label}
        statusLabel={t.checkout.buying}
        size={size}
        fullWidth={fullWidth}
        className={className}
        onPress={() => void buy()}
      />
      {notice ? (
        <p className="max-w-sm text-sm leading-5 text-muted">{notice}</p>
      ) : null}
    </div>
  );
}
