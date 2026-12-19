import { toast } from '@heroui/react';
import { useState } from 'react';
import { localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { startCheckout } from '../lib/checkout-api.ts';
import { LoadingButton } from './loading-button.tsx';

export function PurchaseButton({
  size,
  fullWidth,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  className?: string;
}) {
  const { locale, t } = useI18n();
  const [pending, setPending] = useState(false);
  async function buy() {
    if (pending) return;
    setPending(true);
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
    <LoadingButton
      busy={pending}
      disabled={pending}
      label={t.checkout.buyBlocksPro}
      statusLabel={t.checkout.buying}
      size={size}
      fullWidth={fullWidth}
      className={className}
      onPress={() => void buy()}
    />
  );
}
