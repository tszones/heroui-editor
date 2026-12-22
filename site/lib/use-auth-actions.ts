import { type FormEvent, useState } from 'react';
import { useSearch } from 'wouter';
import { useI18n } from '../i18n/provider.tsx';
import { type AccountErrorCode, returnedSignInError } from './account-api.ts';
import { githubSignIn, signInEmail, signUpEmail } from './auth-store.ts';

type Pending = 'form' | 'github' | null;

export function useAuthActions(
  mode: 'login' | 'register',
  destination: string,
  /** This page again, with the same destination, for a sign-in GitHub refused. */
  retryUrl: string
) {
  const search = useSearch();
  const { locale } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<AccountErrorCode | null>(() =>
    returnedSignInError(search)
  );
  const [pending, setPending] = useState<Pending>(null);
  const isLogin = mode === 'login';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending('form');
    const result = isLogin
      ? await signInEmail(email, password)
      : await signUpEmail(name, email, password, locale);
    if (!result.ok) {
      setError(result.error);
      setPending(null);
      return;
    }
    // The back button then skips the form that has done its work.
    window.location.replace(destination);
  }
  async function github() {
    setError(null);
    setPending('github');
    const result = await githubSignIn(destination, retryUrl);
    if (!result.ok) {
      setError(result.error);
      setPending(null);
    }
  }
  return {
    isLogin,
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    error,
    pending,
    submit,
    github,
  };
}

export type AuthActions = ReturnType<typeof useAuthActions>;
