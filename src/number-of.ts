/** `Number()` throws on some objects that valid JSON can hold. */
export const numberOf = (value: unknown): number =>
  typeof value === 'number' || typeof value === 'string'
    ? Number(value)
    : Number.NaN;
