import type { BlockDefinition } from './define-block.ts';

const kindOf = (value: unknown): string =>
  value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value;

/** A field that starts as null may hold anything later on. */
const fits = (start: unknown, value: unknown): boolean =>
  value !== undefined && (start === null || kindOf(start) === kindOf(value));

/**
 * The fields of a saved block. Documents outlive code, so a field that is
 * missing or has another kind of value starts over instead of reaching `View`.
 */
export function readBlockData<Data extends object>(
  { data, upgrade }: BlockDefinition<Data>,
  saved: Record<string, unknown>
): Data {
  const source: Record<string, unknown> = upgrade
    ? { ...saved, ...upgrade(saved) }
    : saved;
  const fields = Object.entries(data).map(([name, start]) => [
    name,
    fits(start, source[name]) ? source[name] : start,
  ]);
  return Object.fromEntries(fields) as Data;
}

/** Data written by `exportHtml` and by Markdown. Null when it is damaged. */
export function parseBlockData(
  source: string | undefined
): Record<string, unknown> | null {
  if (!source) return null;
  try {
    const value: unknown = JSON.parse(source);
    return kindOf(value) === 'object'
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Code of the host. When it fails, one block falls back, not the document. */
export function safely<Result>(
  { type }: BlockDefinition,
  run: () => Result,
  instead: Result
): Result {
  try {
    return run();
  } catch (error) {
    console.error(`Block "${type}":`, error);
    return instead;
  }
}

/** Own fields first, then what the writer typed inside. */
export function blockText(
  definition: BlockDefinition,
  data: object,
  content: string
): string {
  const read = () => definition.toText?.(data) ?? '';
  const own = safely(definition, read, '');
  return own && content ? `${own}\n\n${content}` : own || content;
}
