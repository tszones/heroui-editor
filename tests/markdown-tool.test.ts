import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { agentFiles, siteOrigin } from '../site/lib/agent-content.ts';
import { zip } from '../site/lib/zip.ts';

const origin = siteOrigin();

test('the page is in the sitemap in both languages', () => {
  const sitemap = agentFiles(origin).get('/sitemap.xml') ?? '';
  expect(sitemap).toContain(`<loc>${origin}/word-to-markdown</loc>`);
  expect(sitemap).toContain(`<loc>${origin}/zh-CN/word-to-markdown</loc>`);
});

test('the page has a share image in both languages', () => {
  for (const locale of ['en', 'zh-CN'])
    expect(
      existsSync(
        new URL(
          `../site/public/share/word-to-markdown-${locale}.png`,
          import.meta.url
        )
      )
    ).toBe(true);
});

test('a zip names each file, with its size and checksum', async () => {
  const text = new TextEncoder().encode('# 标题\n');
  const picture = new Uint8Array([137, 80, 78, 71, 0, 255]);
  const file = Buffer.from(
    await zip([
      { name: 'document.md', data: text },
      { name: 'image-1.png', data: picture },
    ]).arrayBuffer()
  );
  // The last record says where the directory is.
  const end = file.length - 22;
  expect(file.readUInt32LE(end)).toBe(0x06_05_4b_50);
  expect(file.readUInt16LE(end + 10)).toBe(2);
  let entry = file.readUInt32LE(end + 16);
  for (const [name, data] of [
    ['document.md', text],
    ['image-1.png', picture],
  ] as const) {
    expect(file.readUInt32LE(entry)).toBe(0x02_01_4b_50);
    expect(file.readUInt32LE(entry + 16)).toBe(crc32(data));
    expect(file.readUInt32LE(entry + 24)).toBe(data.length);
    const label = file.readUInt16LE(entry + 28);
    expect(file.toString('utf8', entry + 46, entry + 46 + label)).toBe(name);
    const start = file.readUInt32LE(entry + 42) + 30 + label;
    expect(file.subarray(start, start + data.length)).toEqual(
      Buffer.from(data)
    );
    entry += 46 + label;
  }
});
