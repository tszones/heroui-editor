import type { BlockDefinition } from './define-block.ts';
import { isTooDeep } from './json-depth.ts';

const kindOf = (value: unknown): string =>
  value === null ? 'null' : Array.isArray(value) ? 'list' : typeof value;

/** A field that starts as null may hold anything later on. */
const fits = (start: unknown, value: unknown): boolean =>
  value !== undefined &&
  (start === null || kindOf(start) === kindOf(value)) &&
  !isTooDeep(value);

const lexicalFields = new Set(
  'type version children direction format indent textFormat textStyle $ $slots'.split(
    ' '
  )
);
/** Kept when `upgrade` fails, so that saving again loses nothing. */
const ownFields = (saved: Record<string, unknown>) =>
  Object.entries(saved).filter(
    ([name, value]) => !lexicalFields.has(name) && !isTooDeep(value)
  );

/**
 * The fields of a saved block. Documents outlive code, so a field that is
 * missing or has another kind of value starts over instead of reaching `View`.
 */
export function readBlockData<Data extends object>(
  {
    type,
    data,
    upgrade,
  }: Pick<BlockDefinition<Data>, 'type' | 'data' | 'upgrade'>,
  saved: Record<string, unknown>
): Data {
  const upgraded: Record<string, unknown> | null = upgrade
    ? safely({ type }, () => ({ ...saved, ...upgrade(saved) }), null)
    : saved;
  const source = upgraded ?? saved;
  const fields = Object.entries(data).map(([name, start]) => [
    name,
    fits(start, source[name]) ? source[name] : start,
  ]);
  return Object.fromEntries([
    ...(upgraded ? [] : ownFields(saved)),
    ...fields,
  ]) as Data;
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
  { type }: Pick<BlockDefinition, 'type'>,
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

/** Classes of the element around the text of a block. */
export function contentClass(
  definition: BlockDefinition,
  data: object,
  parentData: Readonly<Record<string, unknown>>
): string | undefined {
  const read = () => definition.contentClassName?.({ data, parentData });
  return safely(definition, read, undefined);
}

/** Own fields first, then what the writer typed inside. */
export function blockText(
  definition: BlockDefinition,
  data: object,
  content: string
): string {
  const read = () => `${definition.toText?.(data) ?? ''}`;
  const own = safely(definition, read, '');
  return own && content ? `${own}\n\n${content}` : own || content;
}
