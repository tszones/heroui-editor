import type { ReactNode } from 'react';

import { loadPart } from './stale-build.ts';

/** Fired before a toast is queued so the app can fetch its region. */
export const TOAST_EVENT = 'heroui-editor:toast';

type HeroToast = (typeof import('@heroui/react'))['toast'];
type ToastOptions = Parameters<HeroToast['success']>[1];

function loadToast() {
  return loadPart(() => import('../components/toast-host.tsx'));
}

function announce() {
  if (typeof window !== 'undefined')
    window.dispatchEvent(new Event(TOAST_EVENT));
}

/**
 * Sends a toast through the lazily loaded region. The queue keeps the toast
 * until the region mounts, so a first click can load the chunk and show it.
 */
export const toast = {
  success(message: ReactNode, options?: ToastOptions) {
    announce();
    void loadToast().then(({ toast: show }) => show.success(message, options));
  },
  danger(message: ReactNode, options?: ToastOptions) {
    announce();
    void loadToast().then(({ toast: show }) => show.danger(message, options));
  },
  warning(message: ReactNode, options?: ToastOptions) {
    announce();
    void loadToast().then(({ toast: show }) => show.warning(message, options));
  },
};
