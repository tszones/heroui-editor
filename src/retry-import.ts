// Chromium may remember a failed module fetch within the document. Accept only
// the expected hashed JS sibling of this build, never an arbitrary error URL.
function failedAsset(name: string, error: unknown) {
  if (!(error instanceof TypeError)) return;
  const prefix = 'Failed to fetch dynamically imported module: ';
  if (!error.message.startsWith(prefix)) return;
  const url = error.message.slice(prefix.length);
  const file = url.slice(url.lastIndexOf('/') + 1);
  if (!file.startsWith(name + '-')) return;
  if (!/^[a-zA-Z0-9_-]{8}[.]js$/.test(file.slice(name.length + 1))) return;
  // A literal new URL with import.meta.url makes Vite emit the directory's
  // index.ts as an asset. Resolve the sibling against the running script.
  const source = import.meta.url;
  const base = new URL('.', source);
  if (typeof window !== 'undefined' && base.origin === location.origin &&
      url === base.href + file) return url;
}

export function retryImport<T>(name: string, first: () => Promise<T>) {
  let request: Promise<T> | undefined;
  let asset: string | undefined;
  let attempt = 0;
  return () => {
    if (request) return request;
    // A fragment changes the module identity without changing the HTTP URL.
    // One import per attempt. No timer, preflight fetch or automatic retry.
    const next: Promise<T> = asset
      ? import(/* @vite-ignore */ `${asset}#retry-${++attempt}`)
      : first();
    request = next.catch((error) => {
      request = undefined;
      asset ??= failedAsset(name, error);
      throw error;
    });
    return request;
  };
}
