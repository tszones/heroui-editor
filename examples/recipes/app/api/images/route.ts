import { createUpload } from '../../../lib/storage';

export async function POST(request: Request) {
  const { type, size } = await request.json();
  const upload = await createUpload({ type, size });
  if (!upload) {
    const error = 'Use a PNG, JPEG, WebP, AVIF or GIF up to 10 MB.';
    return Response.json({ error }, { status: 400 });
  }
  return Response.json(upload);
}
