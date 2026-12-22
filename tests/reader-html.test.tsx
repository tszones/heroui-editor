import { expect, test } from 'bun:test';
import type { CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { elementsToHtml } from '../src/reader-html.ts';

const styles: CSSProperties[] = [
  { lineHeight: 1.6, fontWeight: 700, opacity: 0.5, zIndex: 2 },
  { flex: 1, flexGrow: 2, order: 3, columnCount: 2, gridRow: 1, gridColumn: 2 },
  { fontSize: 18, margin: 0, marginTop: -4, gridRowGap: 8, columnGap: 12 },
  { fillOpacity: 0.4, strokeWidth: 2, aspectRatio: 1.5, WebkitLineClamp: 3 },
];

test.each(
  styles
)('numbers in a style get the unit React gives them: %p', (style) => {
  const element = <div style={style}>Text</div>;
  expect(elementsToHtml(element)).toBe(renderToStaticMarkup(element));
});
