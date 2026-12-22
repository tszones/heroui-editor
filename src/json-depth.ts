/** Far more than a real field needs. */
const deepest = 60;

/** `JSON.parse` reads deeper values than `JSON.stringify` can write back. */
export function isTooDeep(value: unknown, levels = deepest): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return (
    levels === 0 ||
    Object.values(value).some((inside) => isTooDeep(inside, levels - 1))
  );
}
