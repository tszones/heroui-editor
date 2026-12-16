import {
  $getSelectionStyleValueForProperty,
  $patchStyleText,
} from '@lexical/selection';
import {
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';

/**
 * Inline style properties the toolbar can set. They live on the text node, so
 * they survive JSON round trips and do not need a second CSS layer.
 */
export interface TextStyleState {
  fontFamily: string;
  fontSize: string;
  color: string;
  backgroundColor: string;
}

export const emptyTextStyle: TextStyleState = {
  fontFamily: '',
  fontSize: '',
  color: '',
  backgroundColor: '',
};

export const fontFamilies = [
  { id: '', label: 'Default' },
  { id: 'var(--font-sans, sans-serif)', label: 'Sans serif' },
  { id: 'var(--font-serif, serif)', label: 'Serif' },
  { id: 'var(--font-mono, monospace)', label: 'Monospace' },
] as const;

/** Sizes stay in rem so a host that changes its root size keeps the ratio. */
export const fontSizes = [
  { id: '', label: 'Default' },
  { id: '0.8125rem', label: 'Small' },
  { id: '0.9375rem', label: 'Normal' },
  { id: '1.0625rem', label: 'Large' },
  { id: '1.25rem', label: 'Larger' },
  { id: '1.5rem', label: 'Largest' },
] as const;

/**
 * Colors are HeroUI semantic tokens, not literals, so the text follows the
 * host theme in light and dark mode.
 */
export const textColors = [
  { id: '', label: 'Default' },
  { id: 'var(--muted)', label: 'Muted' },
  { id: 'var(--accent)', label: 'Accent' },
  { id: 'var(--success-soft-foreground)', label: 'Success' },
  { id: 'var(--warning-soft-foreground)', label: 'Warning' },
  { id: 'var(--danger-soft-foreground)', label: 'Danger' },
] as const;

export const highlightColors = [
  { id: '', label: 'No highlight' },
  { id: 'var(--warning-soft)', label: 'Amber' },
  { id: 'var(--success-soft)', label: 'Green' },
  { id: 'var(--accent-soft)', label: 'Blue' },
  { id: 'var(--danger-soft)', label: 'Red' },
] as const;

/** Must run inside a read. Returns the value at the selection anchor. */
export function $readTextStyle(): TextStyleState {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return emptyTextStyle;
  return {
    fontFamily: $getSelectionStyleValueForProperty(
      selection,
      'font-family',
      ''
    ),
    fontSize: $getSelectionStyleValueForProperty(selection, 'font-size', ''),
    color: $getSelectionStyleValueForProperty(selection, 'color', ''),
    backgroundColor: $getSelectionStyleValueForProperty(
      selection,
      'background-color',
      ''
    ),
  };
}

/**
 * Applies inline styles to the selected characters. An empty value removes the
 * property, so the host theme takes over again.
 */
export function applyTextStyle(
  editor: LexicalEditor,
  style: Partial<TextStyleState>
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      const patch: Record<string, string | null> = {};
      if (style.fontFamily !== undefined)
        patch['font-family'] = style.fontFamily || null;
      if (style.fontSize !== undefined)
        patch['font-size'] = style.fontSize || null;
      if (style.color !== undefined) patch.color = style.color || null;
      if (style.backgroundColor !== undefined) {
        patch['background-color'] = style.backgroundColor || null;
      }
      $patchStyleText(selection, patch);
    },
    { tag: HISTORY_PUSH_TAG }
  );
}
