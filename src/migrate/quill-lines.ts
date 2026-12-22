/** A Quill document: `quill.getContents()`, its `ops`, or either as JSON text. */
export type QuillDelta = { ops: readonly QuillOp[] } | readonly QuillOp[];
export interface QuillOp {
  insert?: unknown;
  attributes?: Attributes | null;
}

export type Attributes = Record<string, unknown>;

export interface Part {
  value: unknown;
  attributes: Attributes;
  at: string;
}
export interface Line {
  parts: Part[];
  attributes: Attributes;
  at: string;
  /** The operation also holds text, which reports its unknown attributes. */
  withText?: boolean;
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const isSet = (value: unknown) =>
  value !== undefined && value !== null && value !== false && value !== '';

export function readOps(input: QuillDelta | string): readonly QuillOp[] {
  let data: unknown = input;
  // An export of a text column can hold JSON inside a JSON string.
  while (typeof data === 'string') data = JSON.parse(data);
  const ops = isRecord(data) ? data.ops : data;
  if (!Array.isArray(ops))
    throw new TypeError('Expected a Quill Delta: an object with an ops array');
  if (
    ops.some(
      (op) =>
        !isRecord(op) || (typeof op.insert !== 'string' && !isRecord(op.insert))
    )
  )
    throw new TypeError(
      'Expected a Quill document. This Delta has retain or delete, so it is a change to one'
    );
  return ops;
}

/** Quill keeps the block format on the newline that ends each line. */
export function readLines(ops: readonly QuillOp[]): Line[] {
  const lines: Line[] = [];
  let parts: Part[] = [];
  ops.forEach((op, index) => {
    const at = `ops[${index}]`;
    const attributes = Object.fromEntries(
      Object.entries(op.attributes ?? {}).filter(([, value]) => isSet(value))
    );
    if (typeof op.insert !== 'string') {
      parts.push({ value: op.insert, attributes, at });
      if (isBlockEmbed(op.insert)) {
        lines.push({ parts, attributes, at });
        parts = [];
      }
      return;
    }
    const withText = /[^\n]/.test(op.insert);
    op.insert
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .forEach((value, i) => {
        if (i > 0) {
          lines.push({ parts, attributes, at, withText });
          parts = [];
        }
        if (value) parts.push({ value, attributes, at });
      });
  });
  if (parts.length) lines.push({ parts, attributes: {}, at: parts[0].at });
  return lines;
}

export const isBlockEmbed = (value: unknown) =>
  isRecord(value) && ['video', 'divider', 'hr'].some((name) => name in value);
