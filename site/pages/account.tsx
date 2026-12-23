import { Redirect } from 'wouter';
import {
  AccessErrorMessage,
  AccessLoading,
  useAuth,
} from '../components/account-access.tsx';
import {
  DeviceSettings,
  EmailSettings,
  PasswordSettings,
} from '../components/account-settings.tsx';
import { useOverview } from '../components/confirm-email.tsx';
import { LoadingButton } from '../components/loading-button.tsx';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { reloadOverview } from '../lib/account-overview-store.ts';
import '../route-utilities/account.css';

function Settings() {
  const { t } = useI18n();
  const copy = t.account.access;
  const { value, error } = useOverview();
  if (!value && !error) return <AccessLoading />;
  return (
    <div className="site-container max-w-2xl py-10 sm:py-14">
      <Seo
        title={copy.settings.title + ' | HeroUI Editor'}
        description={copy.settings.title}
        noindex
      />
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">
        {copy.settings.title}
      </h1>
      {value ? (
        <div className="flex flex-col gap-5">
          <EmailSettings overview={value} />
          <PasswordSettings hasPassword={value.hasPassword} />
          <DeviceSettings />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-4">
          <AccessErrorMessage error={error} />
          <LoadingButton
            busy={false}
            label={copy.tryAgain}
            statusLabel={copy.loading}
            onPress={() => void reloadOverview()}
          />
        </div>
      )}
    </div>
  );
}

export function AccountPage() {
  const auth = useAuth();
  if (auth.status === 'loading') return <AccessLoading />;
  if (!auth.user) return <Redirect to="/login?next=%2Faccount" replace />;
  return <Settings />;
}
