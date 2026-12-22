/** `variants` under the names of 0.8. */
import { warnOld } from './deprecation.ts';
import type { SelectionToolbarEditorVariant } from './editor-variant-model.ts';

export interface OldVariants {
  /** @deprecated Use `selectionToolbar`. */
  floatingToolbar?: SelectionToolbarEditorVariant;
}

export function selectionToolbarVariant({
  floatingToolbar,
  selectionToolbar = floatingToolbar,
}: OldVariants & { selectionToolbar?: SelectionToolbarEditorVariant }) {
  if (floatingToolbar !== undefined)
    warnOld('variants.floatingToolbar', 'variants.selectionToolbar');
  return selectionToolbar;
}
