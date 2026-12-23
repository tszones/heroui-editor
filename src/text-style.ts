import { $getSelectionStyleValueForProperty } from '@lexical/selection';
import { $getSelection, $isRangeSelection } from 'lexical';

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
  { id: '', label: 'Default', name: 'fontDefault' },
  { id: 'var(--font-sans, sans-serif)', label: 'Sans serif', name: 'fontSans' },
  { id: 'var(--font-serif, serif)', label: 'Serif', name: 'fontSerif' },
  { id: 'var(--font-mono, monospace)', label: 'Monospace', name: 'fontMono' },
] as const;

/** Sizes stay in rem so a host that changes its root size keeps the ratio. */
export const fontSizes = [
  { id: '', name: 'sizeDefault' },
  { id: '0.8125rem', name: 'sizeSmall' },
  { id: '0.9375rem', name: 'sizeNormal' },
  { id: '1.0625rem', name: 'sizeLarge' },
  { id: '1.25rem', name: 'sizeLarger' },
  { id: '1.5rem', name: 'sizeLargest' },
] as const;

/**
 * Colors are HeroUI semantic tokens, not literals, so the text follows the
 * host theme in light and dark mode.
 */
export type ColorName =
  | 'default'
  | 'muted'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'none';

export const textColors = [
  { id: '', name: 'default' },
  { id: 'var(--muted)', name: 'muted' },
  { id: 'var(--accent)', name: 'accent' },
  { id: 'var(--success-soft-foreground)', name: 'success' },
  { id: 'var(--warning-soft-foreground)', name: 'warning' },
  { id: 'var(--danger-soft-foreground)', name: 'danger' },
] as const satisfies readonly { id: string; name: ColorName }[];

type MarkerName = 'warning' | 'success' | 'accent' | 'danger';

const marker = <Name extends MarkerName>(name: Name) =>
  `color-mix(in oklab, var(--${name}) 36%, transparent)` as const;

/** Documents saved before 0.2.0 store the paler `var(--warning-soft)`. */
export function currentHighlight(value: string): string {
  const name = value.match(/^var\(--(\w+)-soft\)$/)?.[1];
  return highlightColors.find((color) => color.name === name)?.id ?? value;
}

export const highlightColors = [
  { id: '', name: 'none' },
  { id: marker('warning'), name: 'warning' },
  { id: marker('success'), name: 'success' },
  { id: marker('accent'), name: 'accent' },
  { id: marker('danger'), name: 'danger' },
] as const satisfies readonly { id: string; name: ColorName }[];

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
