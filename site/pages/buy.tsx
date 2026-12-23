import { buttonVariants } from '@heroui/react';
import { useCallback, useSyncExternalStore } from 'react';
import { Link, useSearch } from 'wouter';
import { AccessPage } from '../components/account-access.tsx';
import { LoadingButton } from '../components/loading-button.tsx';
import { LoadingIcon } from '../components/loading-icon.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import {
  buttonPageIn,
  buyNow,
  getBuyState,
  getServerBuyState,
  subscribeBuy,
} from '../lib/buy-now.ts';
import '../route-utilities/buy.css';

/** On the way to the payment page, so nobody has to press the button twice. */
export function BuyPage() {
  const { locale, t } = useI18n();
  const back = buttonPageIn(useSearch());
  const subscribe = useCallback(
    (listener: () => void) => subscribeBuy(listener, locale),
    [locale]
  );
  const state = useSyncExternalStore(subscribe, getBuyState, getServerBuyState);
  const copy = t.checkout;
  if (state === 'opening')
    return (
      <div className="site-container flex min-h-[50svh] flex-col items-center justify-center gap-4 py-20">
        <Seo
          title={copy.title + ' | HeroUI Editor'}
          description={copy.title}
          noindex
        />
        <LoadingIcon size="lg" decorative />
        <output>{copy.buying}</output>
      </div>
    );
  return (
    <AccessPage title={copy.title}>
      <p role="alert">{state === 'closed' ? copy.disabled : copy.failed}</p>
      <div className="mt-6 flex flex-col gap-3">
        {state === 'failed' ? (
          <LoadingButton
            fullWidth
            busy={false}
            label={t.account.access.tryAgain}
            statusLabel={copy.buying}
            onPress={() => void buyNow(locale)}
          />
        ) : null}
        <Link
          href={back}
          className={buttonVariants({ variant: 'secondary', fullWidth: true })}
        >
          {copy.back}
        </Link>
      </div>
    </AccessPage>
  );
}
