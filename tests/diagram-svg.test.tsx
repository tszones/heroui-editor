import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { DiagramSvg } from '../src/diagram-svg.tsx';

test('a diagram is laid out and painted inside its own box', () => {
  const html = renderToStaticMarkup(
    <DiagramSvg svg="<svg></svg>" label="Diagram" />
  );
  // Both parts need a block box, so they cannot depend on the host's classes.
  expect(html).toContain('contain:layout paint');
  expect(html).toContain('display:block');
  expect(html).toContain('<svg></svg>');
});
