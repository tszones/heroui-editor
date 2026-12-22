import { AwsClient } from 'aws4fetch';

const extensions = new Map([
  ['image/avif', 'avif'],
  ['image/gif', 'gif'],
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);
const maxBytes = 10 * 1024 * 1024;

/** Returns an address that takes this one file during the next five minutes. */
export async function createUpload(file: { type: string; size: number }) {
  const extension = extensions.get(file.type);
  if (!extension || !(file.size > 0 && file.size <= maxBytes)) return;

  const key = `images/${crypto.randomUUID()}.${extension}`;
  const target = new URL(`${process.env.S3_BUCKET_URL}/${key}`);
  target.searchParams.set('X-Amz-Expires', '300');

  const storage = new AwsClient({
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '',
    region: process.env.S3_REGION,
    service: 's3',
  });
  const signed = await storage.sign(target.href, {
    method: 'PUT',
    headers: { 'Content-Type': file.type, 'Content-Length': `${file.size}` },
    // Signs both headers too: another type or a bigger file is refused.
    aws: { signQuery: true, allHeaders: true },
  });
  return {
    uploadUrl: signed.url,
    url: `${process.env.S3_PUBLIC_URL}/${key}`,
  };
}
