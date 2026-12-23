/** The editor calls this for every picture that is pasted, dropped or chosen. */
export async function uploadImage(file: File, signal: AbortSignal) {
  const response = await fetch('/admin/images', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
    signal,
  });
  if (!response.ok) throw new Error(await response.text());
  return response.text();
}
