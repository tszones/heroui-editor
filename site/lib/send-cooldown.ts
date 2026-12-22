import { useSyncExternalStore } from 'react';

const waitMs = 60 * 1000;
let until = 0;

function subscribe(listener: () => void) {
  const timer = setInterval(listener, 500);
  return () => clearInterval(timer);
}

/** Starts the pause before the same email can be asked for again. */
export function startSendCooldown() {
  until = Date.now() + waitMs;
}

export function endSendCooldown() {
  until = 0;
}

/** Seconds that are left, 0 when sending is possible. */
export function useSendCooldown() {
  return useSyncExternalStore(
    subscribe,
    () => Math.max(0, Math.ceil((until - Date.now()) / 1000)),
    () => 0
  );
}
