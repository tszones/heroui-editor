import { afterEach, expect, test } from 'bun:test';
import { uploadHostedImage } from '../site/lib/hosted-image.ts';

const originalFetch = globalThis.fetch;

function mockFetch(
  handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
) {
  globalThis.fetch = Object.assign(handler, {
    preconnect: originalFetch.preconnect,
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('hosted upload posts multipart file with session credentials and signal', async () => {
  let request: Request | undefined;
  mockFetch(async (input, init) => {
    request = new Request(new URL(String(input), 'http://localhost'), init);
    return Response.json(
      {
        id: 'id-1',
        key: 'images/2026/key.png',
        url: '/api/media/images/2026/key.png',
      },
      { status: 201 }
    );
  });
  const file = new File([new Uint8Array([1, 2, 3])], 'photo.png', {
    type: 'image/png',
  });
  const controller = new AbortController();
  const url = await uploadHostedImage(file, controller.signal);
  expect(url).toBe('/api/media/images/2026/key.png');
  expect(request?.method).toBe('POST');
  expect(request?.url).toBe('http://localhost/api/media');
  expect(request?.credentials).toBe('include');
  expect(request?.signal).toBe(controller.signal);
  const form = await request?.formData();
  const sent = form?.get('file');
  expect(sent).toBeInstanceOf(File);
  expect((sent as File).name).toBe('photo.png');
  expect((sent as File).type).toBe('image/png');
});

test('hosted upload surfaces server errors and rejects invalid responses', async () => {
  mockFetch(async () =>
    Response.json({ error: 'Unauthorized' }, { status: 401 })
  );
  await expect(
    uploadHostedImage(new File(['x'], 'x.png'), new AbortController().signal)
  ).rejects.toThrow('Unauthorized');

  mockFetch(async () =>
    Response.json({ error: 'Storage quota exceeded' }, { status: 429 })
  );
  await expect(
    uploadHostedImage(new File(['x'], 'x.png'), new AbortController().signal)
  ).rejects.toThrow('Storage quota exceeded');

  mockFetch(async () =>
    Response.json({ url: 'https://evil.example/x.png' }, { status: 201 })
  );
  await expect(
    uploadHostedImage(new File(['x'], 'x.png'), new AbortController().signal)
  ).rejects.toThrow('invalid response');
});
