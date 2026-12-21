/** Table frame. `default` is the current bordered grid. */
export const tableEditorVariants = [
  'default',
  'striped',
  'minimal',
  'card',
] as const;
export type TableEditorVariant = (typeof tableEditorVariants)[number];

/** Selection toolbar chrome. `default` is the current rounded overlay. */
export const floatingToolbarEditorVariants = [
  'default',
  'pill',
  'minimal',
] as const;
export type FloatingToolbarEditorVariant =
  (typeof floatingToolbarEditorVariants)[number];

/** H1–H3 rhythm. `default` is the current heading scale. */
export const headingEditorVariants = [
  'default',
  'editorial',
  'compact',
] as const;
export type HeadingEditorVariant = (typeof headingEditorVariants)[number];

/** Slash menu density. `default` is the current menu. */
export const slashMenuEditorVariants = [
  'default',
  'compact',
  'spacious',
] as const;
export type SlashMenuEditorVariant = (typeof slashMenuEditorVariants)[number];

/** Visual treatments. Each omitted group stays on the original appearance. */
export interface EditorVariants {
  table?: TableEditorVariant;
  floatingToolbar?: FloatingToolbarEditorVariant;
  heading?: HeadingEditorVariant;
  slashMenu?: SlashMenuEditorVariant;
}

export const defaultEditorVariants: Required<EditorVariants> = {
  table: 'default',
  floatingToolbar: 'default',
  heading: 'default',
  slashMenu: 'default',
};

function pickVariant<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === 'string' && allowed.includes(value as T)
    ? (value as T)
    : fallback;
}

/** Unknown or non-object input falls back per group so a bad host stays usable. */
export function resolveEditorVariants(
  value: unknown
): Required<EditorVariants> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ...defaultEditorVariants };
  }
  const record = value as EditorVariants;
  return {
    table: pickVariant(record.table, tableEditorVariants, 'default'),
    floatingToolbar: pickVariant(
      record.floatingToolbar,
      floatingToolbarEditorVariants,
      'default'
    ),
    heading: pickVariant(record.heading, headingEditorVariants, 'default'),
    slashMenu: pickVariant(
      record.slashMenu,
      slashMenuEditorVariants,
      'default'
    ),
  };
}
