type Version = [number, number, number];

function parse(version: string): Version | undefined {
  const match = version.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  return match
    ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)]
    : undefined;
}

export function compareVersions(left: string, right: string) {
  const a = parse(left) ?? [0, 0, 0];
  const b = parse(right) ?? [0, 0, 0];
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** `^1.2.3` and `>=1.2.3`, the only forms the editor's package.json uses. */
export function satisfies(version: string, range: string) {
  const found = parse(version);
  const wanted = parse(range);
  if (!found || !wanted) return true;
  if (compareVersions(version, range) < 0) return false;
  return !range.startsWith('^') || found[0] === wanted[0];
}

/**
 * Whether a range in package.json can lead to a fitting version. Only its major
 * version is certain: `^3.0.0` may well install 3.4.
 */
export function mayInstall(declared: string, range: string) {
  if (!/^[\^~>=v\s]*\d/.test(declared) || declared.includes('||')) return true;
  const major = parse(declared)?.[0] ?? 0;
  const wanted = parse(range)?.[0] ?? 0;
  if (/^\s*>/.test(declared)) return true;
  return range.startsWith('^') ? major === wanted : major >= wanted;
}
