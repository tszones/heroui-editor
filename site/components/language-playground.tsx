import { useLayoutEffect } from 'react';
import { useLocation } from 'wouter';

import { type Locale, localeSwitchUrl, storeLocale } from '../i18n/config.ts';
import { useDraftEntry } from './playground/playground-draft.ts';

type Props = { next: Locale; current: () => boolean; done: () => void };

// Read the draft after loading: the first edit may have happened while waiting.
// An untouched example needs a fresh entry seeded in the requested language.
export function PlaygroundLanguageChange({ next, current, done }: Props) {
  const [, navigate] = useLocation();
  const { draft } = useDraftEntry();
  useLayoutEffect(() => {
    done();
    if (!current()) return;
    const state = history.state;
    if (draft && state?.playgroundEntry !== draft.id) return;
    storeLocale(next);
    navigate('~' + localeSwitchUrl(next), { replace: true, state: draft ? state : null });
  }, [current, done, draft, navigate, next]);
  return null;
}
