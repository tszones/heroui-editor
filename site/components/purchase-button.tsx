import { toast } from '../lib/toast.ts';
import { useState, useSyncExternalStore } from 'react';
import { localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { hasCode } from '../lib/buy-path.ts';
import { startCheckout } from '../lib/checkout-api.ts';
import {
  getCheckoutServerStatus,
  getCheckoutStatus,
  refreshCheckoutStatus,
  subscribeCheckoutStatus,
} from '../lib/checkout-status.ts';
import { untilClosed } from '../lib/lasting-toast.ts';
import { LoadingButton } from './loading-button.tsx';

export function PurchaseButton({
  label,
  resume = false,
  size,
  fullWidth,
  className,
}: {
  label: string;
  resume?: boolean;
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
  const showStatus = !resume && !enabled;
  const notice = showStatus ? (
    status === 'loading' ? null : (
      <a href={localizePath(locale, '/purchases')} className="underline">
        {t.checkout.downloads}
      </a>
    )
  ) : status === 'live' ? null : (
    t.checkout[status]
  );
  async function buy() {
    if (pending || !enabled) return;
    setPending(true);
    // A changed mode must be shown before another purchase attempt.
    if ((await refreshCheckoutStatus()) !== status) {
      setPending(false);
      return;
    }
    const outcome = await startCheckout({
      locale,
      returnPath: window.location.pathname,
      code: hasCode(window.location.search),
    });
    if (outcome.kind === 'disabled') {
      setPending(false);
      toast.warning(t.checkout.disabled, untilClosed);
      return;
    }
    if (outcome.kind === 'error') {
      setPending(false);
      toast.danger(t.checkout.failed, untilClosed);
      return;
    }
    window.location.assign(outcome.url);
  }
  return (
    <div className={fullWidth ? 'w-full space-y-2' : 'space-y-2'}>
      <LoadingButton
        busy={pending}
        disabled={pending || !enabled}
        label={showStatus ? t.checkout[status] : label}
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
