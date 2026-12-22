import type { ImageUploader } from 'heroui-editor';

async function uploadError(response: Response): Promise<Error> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === 'string' && body.error)
      return new Error(body.error);
  } catch {
    // Fall through to the status-based message.
  }
  return new Error(`Upload failed (${response.status})`);
}

/** Uploads to this site's hosted media endpoint using the signed-in session. */
export const uploadHostedImage: ImageUploader = async (file, signal) => {
  const body = new FormData();
  body.append('file', file);
  const response = await fetch('/api/media', {
    method: 'POST',
    body,
    credentials: 'include',
    signal,
  });
  if (!response.ok) throw await uploadError(response);
  const result = (await response.json()) as { url?: unknown };
  if (typeof result.url !== 'string' || !result.url.startsWith('/api/media/'))
    throw new Error('Upload failed: invalid response');
  return result.url;
};
