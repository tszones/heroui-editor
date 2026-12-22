import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImageUnavailable } from '../src/image-unavailable.tsx';
import { ImagePicture } from '../src/image-view.tsx';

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
    <ImagePicture
      image={broken}
      src={broken.src}
      readOnly={false}
      onFailed={() => {}}
    />
  );
  expect(html).toContain('<img');
  expect(html).toContain(
    'src="https://heroui-editor.tszones.com/docs/installation"'
  );
  expect(html).toContain('alt="Guest demo"');
  expect(html).toContain('referrerPolicy="no-referrer"');
  expect(html).not.toContain('Image could not be loaded');
});

test('a linked image opens the link safely in a new tab', () => {
  const html = renderToStaticMarkup(
    <ImagePicture
      image={{ ...broken, link: 'https://example.com/a' }}
      src={broken.src}
      readOnly
      onFailed={() => {}}
    />
  );
  expect(html).toContain('href="https://example.com/a"');
  expect(html).toContain('rel="noopener noreferrer"');
  expect(html).not.toContain('<button');
});

test('a picture that is only read opens large', () => {
  const picture = (readOnly: boolean) =>
    renderToStaticMarkup(
      <ImagePicture
        image={broken}
        src={broken.src}
        readOnly={readOnly}
        onFailed={() => {}}
      />
    );
  expect(picture(true)).toContain('aria-label="Enlarge image: Guest demo"');
  expect(picture(false)).not.toContain('<button');
});
