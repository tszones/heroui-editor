import {
  type OldVariants,
  selectionToolbarVariant,
} from './deprecated-variants.ts';

/** Table frame. `default` is the current bordered grid. */
export const tableEditorVariants = [
  'default',
  'striped',
  'minimal',
  'card',
] as const;
export type TableEditorVariant = (typeof tableEditorVariants)[number];

/** Selection toolbar chrome. `default` is the current rounded overlay. */
export const selectionToolbarEditorVariants = [
  'default',
  'pill',
  'minimal',
] as const;
export type SelectionToolbarEditorVariant =
  (typeof selectionToolbarEditorVariants)[number];

/** H1–H4 rhythm. `default` is the current heading scale. */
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
export interface EditorVariants extends OldVariants {
  table?: TableEditorVariant;
  selectionToolbar?: SelectionToolbarEditorVariant;
  heading?: HeadingEditorVariant;
  slashMenu?: SlashMenuEditorVariant;
}

export type ResolvedVariants = Required<
  Omit<EditorVariants, keyof OldVariants>
>;

export const defaultEditorVariants: ResolvedVariants = {
  table: 'default',
  selectionToolbar: 'default',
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

/** The groups a reader has. It does not download the names of the others. */
export function contentVariants(
  value: unknown
): Pick<ResolvedVariants, 'table' | 'heading'> {
  const { table, heading } = Object(value) as EditorVariants;
  return {
    table: pickVariant(table, tableEditorVariants, 'default'),
    heading: pickVariant(heading, headingEditorVariants, 'default'),
  };
}

/** Unknown or non-object input falls back per group so a bad host stays usable. */
export function resolveEditorVariants(value: unknown): ResolvedVariants {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ...defaultEditorVariants };
  }
  const record = value as EditorVariants;
  return {
    ...contentVariants(record),
    selectionToolbar: pickVariant(
      selectionToolbarVariant(record),
      selectionToolbarEditorVariants,
      'default'
    ),
    slashMenu: pickVariant(
      record.slashMenu,
      slashMenuEditorVariants,
      'default'
    ),
  };
}
