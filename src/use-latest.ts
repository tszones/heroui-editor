import { useRef } from 'react';

/** Keeps a callback in a ref so editor listeners always call the latest one. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
