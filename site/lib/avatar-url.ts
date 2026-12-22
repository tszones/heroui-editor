/** Only absolute HTTP(S) URLs or root-relative paths on this site are avatars. */
export function safeAvatarUrl(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (
    !value ||
    value.includes('\\') ||
    Array.from(value).some((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127;
    })
  )
    return null;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    if (
      !/^https?:$/.test(url.protocol) ||
      !url.hostname ||
      url.username ||
      url.password
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}
