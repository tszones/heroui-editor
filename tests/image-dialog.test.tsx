import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImageFields } from '../src/image-dialog.tsx';
import { ImageUploadContext } from '../src/image-upload-context.ts';

test('image file picker uses a HeroUI button triggering a hidden native input', () => {
  const html = renderToStaticMarkup(
    <ImageUploadContext.Provider value={async () => '/uploaded.png'}>
      <ImageFields
        src=""
        busy={false}
        onChange={() => {}}
        onFile={() => {}}
        error=""
      />
    </ImageUploadContext.Provider>
  );
  expect(html).toContain('Or choose a file');
  expect(html).toContain('data-slot="button"');
  expect(html).toContain('>Or choose a file</button>');
  const fileInput = html.match(/<input[^>]*type="file"[^>]*>/)?.[0] ?? '';
  expect(fileInput).toContain('accept="image/*"');
  expect(fileInput).toContain('aria-hidden="true"');
  expect(fileInput).toContain('tabindex="-1"');
});
