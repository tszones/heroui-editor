import { type FormEvent, useState } from 'react';
import type { AccountErrorCode } from './account-api.ts';
import { githubSignIn, signInEmail, signUpEmail } from './auth-store.ts';

type Pending = 'form' | 'github' | null;

export function useAuthActions(
  mode: 'login' | 'register',
  destination: string
) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<AccountErrorCode | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const isLogin = mode === 'login';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending('form');
    const result = isLogin
      ? await signInEmail(email, password)
      : await signUpEmail(name, email, password);
    if (!result.ok) {
      setError(result.error);
      setPending(null);
      return;
    }
    window.location.assign(destination);
  }
  async function github() {
    setError(null);
    setPending('github');
    const result = await githubSignIn(destination);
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
