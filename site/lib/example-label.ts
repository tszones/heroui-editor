/** Human-readable fallback label for an example slug, preserving its casing. */
export function exampleLabel(example: string) {
  return example.replaceAll('-', ' ');
}
