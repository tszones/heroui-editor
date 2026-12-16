import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImageContent, ImageUnavailable } from '../src/image-node.tsx';

const broken = {
  src: 'https://heroui-editor.tszones.com/docs/installation',
  altText: 'Guest demo',
};

test('a failed image explains why, keeps the alt text and shows the source', () => {
  const html = renderToStaticMarkup(<ImageUnavailable image={broken} />);
  expect(html).toContain('Image could not be loaded');
  expect(html).toContain('Guest demo');
  expect(html).toContain('https://heroui-editor.tszones.com/docs/installation');
  expect(html).toContain('role="img"');
  // The accessible name still carries the alt text plus the failure.
  expect(html).toContain('aria-label="Guest demo — image could not be loaded"');
});

test('a failed image without alt text falls back to a generic label', () => {
  const html = renderToStaticMarkup(
    <ImageUnavailable image={{ src: '/broken.png', altText: '' }} />
  );
  expect(html).toContain('Image could not be loaded');
  expect(html).toContain('/broken.png');
  expect(html).toContain('aria-label="Image could not be loaded"');
});

test('the loaded path still renders an image with its source and alt text', () => {
  const html = renderToStaticMarkup(
    <ImageContent image={broken} failed={false} onFailed={() => {}} />
  );
  expect(html).toContain('<img');
  expect(html).toContain(
    'src="https://heroui-editor.tszones.com/docs/installation"'
  );
  expect(html).toContain('alt="Guest demo"');
  expect(html).toContain('referrerPolicy="no-referrer"');
  expect(html).not.toContain('Image could not be loaded');
});

test('the failed path swaps the image element for the unavailable notice', () => {
  const html = renderToStaticMarkup(
    <ImageContent image={broken} failed={true} onFailed={() => {}} />
  );
  expect(html).not.toContain('<img');
  expect(html).toContain('Image could not be loaded');
  expect(html).toContain('Guest demo');
});
