import type { ImageUploader } from 'heroui-editor';

export const uploadImage: ImageUploader = async (file, signal) => {
  const response = await fetch('/api/images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: file.type, size: file.size }),
    signal,
  });
  if (!response.ok) throw new Error(`Image refused (${response.status})`);
  const { uploadUrl, url } = await response.json();

  const upload = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
    signal,
  });
  if (!upload.ok) throw new Error(`Upload failed (${upload.status})`);
  return url;
};
