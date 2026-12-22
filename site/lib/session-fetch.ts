/** Network seam for session-owned reads. Tests replace the adapter; callers do not. */
export type SessionFetch = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

const defaultFetch: SessionFetch = (input, init) =>
  globalThis.fetch(input, init);

let adapter: SessionFetch = defaultFetch;

export function sessionFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  return adapter(input, init);
}

/** Omit the adapter to restore global fetch. */
export function setSessionFetchAdapterForTests(next?: SessionFetch) {
  adapter = next ?? defaultFetch;
}
