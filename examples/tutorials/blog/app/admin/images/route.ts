import { sql } from '../../../lib/db';

const types = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const largest = 4 * 1024 * 1024;

/** `proxy.ts` has checked the password already. */
export async function POST(request: Request) {
  const type = request.headers.get('content-type') ?? '';
  if (!types.includes(type))
    return new Response('Use a PNG, JPEG, WebP or GIF.', { status: 415 });
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > largest)
    return new Response('Use a picture up to 4 MB.', { status: 413 });

  const [{ id }] = await sql<{ id: string }[]>`
    insert into images (type, bytes) values (${type}, ${bytes}) returning id
  `;
  return new Response(`/images/${id}`);
}
