export type PreviewOptions = Record<string, boolean>;

/** Keys follow the declaration order in the executable example. */
export function exampleVariantKey(
  defaults: PreviewOptions,
  values: PreviewOptions
) {
  return Object.keys(defaults)
    .map((name) => (values[name] ? '1' : '0'))
    .join('');
}
