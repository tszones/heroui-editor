import { noOptions } from './block-style-state.ts';

export function readOptions(
  value: string | null
): Readonly<Record<string, boolean>> {
  const entries = (value ?? '')
    .split(/\s+/)
    .map((part) => /^([A-Za-z]{1,32})=(true|false)$/.exec(part))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match): [string, boolean] => [match[1], match[2] === 'true']);
  return entries.length ? Object.fromEntries(entries) : noOptions;
}
