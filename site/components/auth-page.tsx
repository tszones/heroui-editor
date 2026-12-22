import { Input, Label, TextField } from '@heroui/react';
import { Github } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { localeBase, localizePath } from '../i18n/config.ts';
import { useI18n } from '../i18n/provider.tsx';
import { Seo } from '../i18n/seo.tsx';
import { type AuthActions, useAuthActions } from '../lib/use-auth-actions.ts';
import { LoadingButton } from './loading-button.tsx';

export type { AuthActions } from '../lib/use-auth-actions.ts';

const FALLBACK_ORIGIN = 'https://heroui-editor.tszones.com';

function siteOrigin() {
  return typeof window === 'undefined'
    ? FALLBACK_ORIGIN
    : window.location.origin;
}

function hasControlCharacters(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function safeNext(
  raw: string | null | undefined,
  fallback = '/purchases'
) {
  if (
    !raw ||
    raw.includes('\\') ||
    hasControlCharacters(raw) ||
    /%(?:2f|5c)/i.test(raw) ||
    !raw.startsWith('/') ||
    raw.startsWith('//')
  )
    return fallback;
  try {
    const origin = siteOrigin();
    const url = new URL(raw, origin);
    const next = url.pathname + url.search + url.hash;
    // Dot segments collapse while parsing, so the result is checked again.
    if (url.origin !== origin || new URL(next, origin).origin !== origin)
      return fallback;
    return next;
  } catch {
    return fallback;
  }
}

export function CredentialFields({ state }: { state: AuthActions }) {
  const { t } = useI18n();
  const { isLogin, pending } = state;
  const copy = isLogin ? t.account.auth.login : t.account.auth.register;
  return (
    <form
      aria-busy={pending === 'form'}
      method="post"
      onSubmit={state.submit}
      className="flex flex-col gap-4"
    >
      {isLogin ? null : (
        <TextField
          isRequired
          name="name"
          value={state.name}
          onChange={state.setName}
        >
          <Label>{t.account.auth.nameLabel}</Label>
          <Input
            autoComplete="name"
            placeholder={t.account.auth.namePlaceholder}
          />
        </TextField>
      )}
      <TextField
        isRequired
        name="email"
        type="email"
        value={state.email}
        onChange={state.setEmail}
      >
        <Label>{t.account.auth.emailLabel}</Label>
        <Input
          autoComplete="email"
          placeholder={t.account.auth.emailPlaceholder}
          className="h-10"
        />
      </TextField>
      <TextField
        isRequired
        name="password"
        type="password"
        value={state.password}
        onChange={state.setPassword}
      >
        <Label>{t.account.auth.passwordLabel}</Label>
        <Input
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          minLength={8}
          placeholder={
            isLogin
              ? t.account.auth.loginPasswordPlaceholder
              : t.account.auth.registerPasswordPlaceholder
          }
          className="h-10"
        />
      </TextField>
      {state.error ? (
        <p
          role="alert"
          className="rounded-lg border border-[var(--danger)]/35 px-3 py-2 text-sm leading-5 text-[var(--danger)]"
        >
          {t.account.errors[state.error]}
        </p>
      ) : null}
      <LoadingButton
        busy={pending === 'form'}
        disabled={pending !== null}
        type="submit"
        fullWidth
        className="mt-1 h-10 gap-2"
        label={copy.submit}
        statusLabel={copy.submitting}
      />
    </form>
  );
}

export function GithubAndSwitch({
  state,
  next,
}: {
  state: AuthActions;
  next: string;
}) {
  const { t } = useI18n();
  const { isLogin, pending } = state;
  const copy = isLogin ? t.account.auth.login : t.account.auth.register;
  const query = '?next=' + encodeURIComponent(next);
  return (
    <>
      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-separator" />
        {t.account.auth.or}
        <span className="h-px flex-1 bg-separator" />
      </div>
      <LoadingButton
        busy={pending === 'github'}
        disabled={pending !== null}
        fullWidth
        variant="secondary"
        className="h-10 gap-2"
        label={t.account.auth.continueGithub}
        statusLabel={t.account.auth.redirectingGithub}
        icon={<Github aria-hidden="true" className="size-4" />}
        onPress={() => void state.github()}
      />
      <p className="mt-6 text-sm text-muted">
        {isLogin
          ? t.account.auth.login.newTo
          : t.account.auth.register.haveAccount}{' '}
        <Link
          href={(isLogin ? '/register' : '/login') + query}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {copy.switchAction}
        </Link>
      </p>
    </>
  );
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const search = useSearch();
  const next = safeNext(new URLSearchParams(search).get('next'));
  const { locale, t } = useI18n();
  const base = localeBase(locale);
  const alreadyLocalized =
    locale !== 'en' &&
    (next === base ||
      next.startsWith(base + '/') ||
      next.startsWith(base + '?') ||
      next.startsWith(base + '#'));
  const destination = alreadyLocalized ? next : localizePath(locale, next);
  const state = useAuthActions(
    mode,
    destination,
    `${localizePath(locale, `/${mode}`)}?next=${encodeURIComponent(next)}`
  );
  const isLogin = mode === 'login';
  const copy = isLogin ? t.account.auth.login : t.account.auth.register;
  return (
    <div className="site-container flex justify-center py-12 sm:py-20">
      <Seo title={copy.seoTitle} description={copy.description} noindex />
      <section className="w-full max-w-sm">
        <header className="mb-7">
          <h1 className="text-2xl font-semibold tracking-tight">
            {copy.title}
          </h1>
        </header>
        <CredentialFields state={state} />
        <GithubAndSwitch state={state} next={next} />
      </section>
    </div>
  );
}
