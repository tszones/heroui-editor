/** Small saved documents, written by hand. */
export type Json = Record<string, unknown>;
export const text = (value: string): Json => ({
  type: 'text',
  text: value,
  version: 1,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
});
export const node = (
  type: string,
  children: Json[],
  extra: Json = {}
): Json => ({
  type,
  version: 1,
  children,
  direction: null,
  format: '',
  indent: 0,
  ...extra,
});
export const paragraph = (...children: (Json | string)[]): Json =>
  node(
    'paragraph',
    children.map((child) => (typeof child === 'string' ? text(child) : child))
  );
export const documentOf = (...children: Json[]) =>
  ({ root: node('root', children) }) as never;
