import { expect, test } from 'bun:test';
import { openZip, ZipError, type ZipLimits } from '../src/zip.ts';
import { type ZipChanges, zip } from './docx-files.ts';

const text = (bytes: Uint8Array | null) =>
  bytes && new TextDecoder().decode(bytes);
const files = {
  'a/Image.png': 'big',
  'a/image.png': 'small',
  '页面.md': '# 你好',
};

const reason = async (work: Promise<unknown>) => {
  try {
    await work;
  } catch (error) {
    if (error instanceof ZipError) return error.code;
    throw error;
  }
  return 'read';
};

test('lists every file as it is named, and tells upper from lower case', async () => {
  const archive = await openZip(zip(files));
  expect(archive.files).toEqual([
    { name: 'a/Image.png', size: 3 },
    { name: 'a/image.png', size: 5 },
    { name: '页面.md', size: 8 },
  ]);
  expect(text(await archive.read('a/Image.png'))).toBe('big');
  expect(text(await archive.read('a/image.png'))).toBe('small');
  expect(text(await archive.read('页面.md'))).toBe('# 你好');
  expect(await archive.read('A/IMAGE.PNG')).toBeNull();
});

test('reads an archive in an archive, and the way big ones store sizes', async () => {
  const outer = await openZip(
    zip({ 'Part-1.zip': zip(files, { wide: true }) })
  );
  const part = await outer.read('Part-1.zip');
  const inner = await openZip(part ?? new Uint8Array());
  expect(text(await inner.read('a/image.png'))).toBe('small');
});

test('reads only the list and the file you ask for', async () => {
  const noise = crypto.getRandomValues(new Uint8Array(60_000));
  const many = Object.fromEntries(
    Array.from({ length: 40 }, (_, index) => [`${index}.bin`, noise])
  );
  const source = new Blob([zip({ ...many, 'last.txt': 'end' })]);
  let read = 0;
  const watched = new Proxy(source, {
    get(target, key) {
      if (key === 'slice')
        return (from: number, to: number) => {
          read += to - from;
          return target.slice(from, to);
        };
      const value = Reflect.get(target, key);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const archive = await openZip(watched);
  expect(text(await archive.read('last.txt'))).toBe('end');
  expect(source.size).toBeGreaterThan(2_000_000);
  expect(read).toBeLessThan(100_000);
});

test('limits count what is unpacked, once for each file', async () => {
  const open = (limits: ZipLimits) => openZip(zip(files), limits);
  expect(await reason(open({ maxFiles: 2 }))).toBe('too-large');
  const small = await open({ maxFileSize: 4 });
  expect(await reason(small.read('a/image.png'))).toBe('too-large');
  const total = await open({ maxSize: 9 });
  await total.read('a/image.png');
  await total.read('a/image.png');
  await total.read('a/Image.png');
  expect(await reason(total.read('页面.md'))).toBe('too-large');
});

test('broken archives say what is wrong', async () => {
  const good = zip(files);
  const first = async (bytes: Uint8Array<ArrayBuffer>) =>
    (await openZip(bytes)).read('a/Image.png');
  const changed = (changes: ZipChanges) => first(zip(files, changes));
  expect(await reason(openZip(new Blob(['hello'])))).toBe('not-zip');
  expect(await reason(openZip(new Uint8Array()))).toBe('not-zip');
  expect(await reason(openZip(good.slice(0, -30)))).toBe('damaged');
  expect(await reason(changed({ claimedSize: 2 }))).toBe('damaged');
  expect(await reason(changed({ flags: 1 }))).toBe('encrypted');
  const broken = good.slice();
  broken[42] ^= 0xff;
  expect(await reason(first(broken))).toBe('damaged');
});
