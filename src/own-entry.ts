/** Documents choose the name, so `constructor` and the like must find nothing. */
export const ownEntry = <Entry>(
  entries: Readonly<Record<string, Entry>>,
  name: string
): Entry | undefined =>
  Object.hasOwn(entries, name) ? entries[name] : undefined;
