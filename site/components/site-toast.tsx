import { lazy, Suspense, useEffect, useState } from 'react';

import { TOAST_EVENT } from '../lib/toast.ts';
import { loadPart } from '../lib/stale-build.ts';

const ToastHost = lazy(async () => ({
  default: (await loadPart(() => import('./toast-host.tsx'))).ToastHost,
}));

/** Keeps the toast region out of the first download until a toast is sent. */
export function SiteToastHost() {
  const [needed, setNeeded] = useState(false);
  useEffect(() => {
    if (needed) return;
    const enable = () => setNeeded(true);
    window.addEventListener(TOAST_EVENT, enable);
    return () => window.removeEventListener(TOAST_EVENT, enable);
  }, [needed]);
  if (!needed) return null;
  return (
    <Suspense fallback={null}>
      <ToastHost />
    </Suspense>
  );
}
